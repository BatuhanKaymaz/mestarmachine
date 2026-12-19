// Sözleşme testi: ayrı bir veritabanında (mestar_test) derlenmiş sunucuyu çalıştırır.
import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { config } from 'dotenv';
import sharp from 'sharp';

config({ path: ['../.env'], quiet: true });
const port = 4100, base = `http://127.0.0.1:${port}/api`, origin = 'http://localhost:3000';
const toTest = (url) => url.replace(/\/mestar$/, '/mestar_test');
const uploads = mkdtempSync(path.join(tmpdir(), 'mestar-up-'));
const env = {
  ...process.env, DATABASE_URL: toTest(process.env.DATABASE_URL), MIGRATE_DATABASE_URL: toTest(process.env.MIGRATE_DATABASE_URL),
  PORT: String(port), UPLOAD_DIR: uploads, ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'ilk-parola-123456',
  PUBLIC_ORIGIN: origin, LOGIN_LIMIT: '100', GLOBAL_LIMIT: '1000',
};
const psql = (sql, db = 'mestar') => execSync(`docker compose exec -T db psql -U postgres -d ${db} -v ON_ERROR_STOP=1 -q`, { cwd: '..', input: sql });
let server, log = '';

async function call(p, { method = 'GET', body, token, cookie, headers = {} } = {}) {
  const form = body instanceof FormData;
  const res = await fetch(base + p, {
    method, body: form ? body : body && JSON.stringify(body),
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(cookie && { Cookie: cookie }), ...(body && !form && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { Origin: origin }), ...headers },
  });
  return { status: res.status, data: await res.json().catch(() => ({})), cookie: res.headers.get('set-cookie')?.split(';')[0], setCookie: res.headers.get('set-cookie') };
}
const login = (username, password) => call('/auth/login', { method: 'POST', body: { username, password } });

before(async () => {
  psql('DROP DATABASE IF EXISTS mestar_test WITH (FORCE); CREATE DATABASE mestar_test;', 'postgres');
  psql('GRANT CONNECT ON DATABASE mestar_test TO mestar_app; GRANT USAGE ON SCHEMA public TO mestar_app; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mestar_app;', 'mestar_test');
  execSync('npx prisma migrate deploy', { env, stdio: 'pipe' });
  execSync('node dist/seed.js', { env, stdio: 'pipe' });
  server = spawn('node', ['dist/main.js'], { env });
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${base}/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`sunucu açılmadı:\n${log}`);
});
after(() => { server?.kill(); rmSync(uploads, { recursive: true, force: true }); });

let admin, editor, categoryId, product;

test('ilk girişte parola değiştirmek zorunlu; kurtarma kodu verilir', async () => {
  const first = await login('admin', 'ilk-parola-123456');
  assert.equal(first.status, 200);
  assert.equal(first.data.user.mustChangePassword, true);
  assert.match(first.setCookie, /HttpOnly/);
  assert.match(first.setCookie, /SameSite=Strict/);
  assert.match(first.setCookie, /Path=\/api\/auth/);
  assert.equal((await call('/admin/products', { token: first.data.accessToken })).status, 403);
  const changed = await call('/auth/change-password', { method: 'POST', token: first.data.accessToken, body: { currentPassword: 'ilk-parola-123456', password: 'kalici-parola-123' } });
  assert.equal(changed.status, 200);
  assert.match(changed.data.recoveryCode, /^([0-9A-F]{4}-){4}[0-9A-F]{4}$/);
  assert.equal((await call('/auth/me', { token: first.data.accessToken })).status, 401, 'eski oturum kapanır');
  admin = (await login('ADMIN', 'kalici-parola-123')).data.accessToken;
  assert.ok(admin);
});

test('oturumsuz ve yabancı kaynaklı istekler reddedilir', async () => {
  assert.equal((await call('/admin/products')).status, 401);
  assert.equal((await call('/admin/products', { token: 'uydurma' })).status, 401);
  const evil = await call('/auth/login', { method: 'POST', body: { username: 'admin', password: 'x' }, headers: { Origin: 'https://kotu.example' } });
  assert.equal(evil.status, 403);
});

test('hata mesajları aynı ve Türkçe tek metin', async () => {
  const unknown = await login('yokboyle', 'x'), wrong = await login('admin', 'x');
  assert.equal(unknown.status, 401);
  assert.deepEqual(unknown.data, wrong.data);
  const extra = await call('/auth/login', { method: 'POST', body: { username: 'admin', password: 'x', role: 'ADMIN' } });
  assert.equal(extra.status, 400);
  assert.equal(typeof extra.data.message, 'string');
});

test('refresh token döner; eskisi tekrar kullanılırsa tüm oturum iptal', async () => {
  const s = await login('admin', 'kalici-parola-123');
  const next = await call('/auth/refresh', { method: 'POST', cookie: s.cookie });
  assert.equal(next.status, 200);
  assert.notEqual(next.cookie, s.cookie);
  assert.equal((await call('/auth/refresh', { method: 'POST', cookie: s.cookie })).status, 401);
  assert.equal((await call('/auth/refresh', { method: 'POST', cookie: next.cookie })).status, 401);
  assert.equal((await call('/auth/me', { token: next.data.accessToken })).status, 401);
});

test('çıkış erişim anahtarını da geçersiz kılar', async () => {
  const s = await login('admin', 'kalici-parola-123');
  await call('/auth/logout', { method: 'POST', cookie: s.cookie });
  assert.equal((await call('/auth/me', { token: s.data.accessToken })).status, 401);
});

test('ürün güncelleme panelin gönderdiği biçimde çalışır', async () => {
  categoryId = (await call('/admin/categories', { token: admin })).data[0].id;
  product = (await call('/admin/products', { token: admin })).data[0];
  assert.equal(product.specs.length, 6);
  product.translations.tr.summary = 'Özet';
  product.specs[0].tr.value = product.specs[0].en.value = '1200';
  const saved = await call(`/admin/products/${product.id}`, { method: 'PUT', token: admin, body: product });
  assert.equal(saved.status, 200, saved.data.message);
  assert.equal(saved.data.specs[0].tr.value, '1200');
  const pub = await call('/public/products?locale=en');
  assert.deepEqual(pub.data[0].alternates, { tr: 'kestart-makinesi', en: 'kestart-machine' });
  assert.equal(pub.data[0].id, undefined, 'iç kimlikler herkese açık yanıtta yok');
  assert.equal((await call('/public/products/kestart-makinesi?locale=tr')).data.summary, 'Özet');
});

test('İngilizcesi olmayan ve taslak ürün görünmez; aynı adres 409', async () => {
  const body = { code: 'T-1', categoryId, status: 'PUBLISHED', featured: false, sortOrder: 5, translations: { tr: { name: 'Yalnız Türkçe' }, en: { name: '', slug: '', summary: '', description: '', seoTitle: '', seoDescription: '' } }, specs: [] };
  const made = await call('/admin/products', { method: 'POST', token: admin, body });
  assert.equal(made.status, 200, made.data.message);
  assert.equal((await call('/public/products?locale=en')).data.length, 3);
  assert.equal((await call('/public/products?locale=tr')).data.length, 4);
  assert.equal((await call('/admin/products', { method: 'POST', token: admin, body })).status, 409);
  await call(`/admin/products/${made.data.id}`, { method: 'PUT', token: admin, body: { ...body, status: 'DRAFT' } });
  assert.equal((await call('/public/products?locale=tr')).data.length, 3);
  assert.equal((await call(`/admin/categories/${categoryId}`, { method: 'DELETE', token: admin })).status, 409);
  assert.equal((await call(`/admin/products/${made.data.id}`, { method: 'DELETE', token: admin })).status, 200);
});

test('görsel: gerçek içerik doğrulanır, WebP olur, silinince diskten gider', async () => {
  const upload = (bytes, name) => { const f = new FormData(); f.append('file', new File([bytes], name, { type: 'image/png' })); return call(`/admin/products/${product.id}/images`, { method: 'POST', token: admin, body: f }); };
  assert.equal((await upload('<svg xmlns="http://www.w3.org/2000/svg"/>', 'x.png')).status, 400);
  assert.equal((await upload(Buffer.alloc(6 * 1024 * 1024), 'big.png')).status, 413);
  const png = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#789' } }).png().withExif({ IFD0: { Artist: 'gizli' } }).toBuffer();
  const ok = await upload(png, '../../a.png');
  assert.equal(ok.status, 200, ok.data.message);
  const image = ok.data.images[0];
  assert.match(image.file, /^\/uploads\/[0-9a-f-]+\.webp$/);
  const res = await fetch(`http://127.0.0.1:${port}${image.file}`);
  assert.equal(res.headers.get('content-type'), 'image/webp');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
  assert.equal(meta.width, 1600);
  assert.equal(meta.exif, undefined);
  await call(`/admin/products/${product.id}/images/${image.id}`, { method: 'PUT', token: admin, body: { alt: { tr: 'Ön', en: 'Front' } } });
  assert.equal((await call('/public/products?locale=en')).data[0].images[0].alt, 'Front');
  assert.equal((await call(`/admin/products/${product.id}/images`, { method: 'PUT', token: admin, body: { order: [image.id] } })).status, 200);
  await call(`/admin/products/${product.id}/images/${image.id}`, { method: 'DELETE', token: admin });
  assert.equal(readdirSync(uploads).length, 0);
  assert.ok(existsSync(uploads));
});

test('editör yetkileri, parola sıfırlama, kurtarma kodu', async () => {
  const made = await call('/admin/users', { method: 'POST', token: admin, body: { name: '', username: 'Editor1', role: 'EDITOR', password: 'gecici-parola-123' } });
  assert.ok(made.status < 300, made.data.message);
  assert.equal(made.data.passwordHash, undefined);
  const first = (await login('editor1', 'gecici-parola-123')).data;
  const changed = await call('/auth/change-password', { method: 'POST', token: first.accessToken, body: { currentPassword: 'gecici-parola-123', password: 'editor-parola-123' } });
  editor = (await login('editor1', 'editor-parola-123')).data.accessToken;
  assert.equal((await call('/admin/users', { token: editor })).status, 403);
  assert.equal((await call('/admin/audit-logs', { token: editor })).status, 403);
  assert.equal((await call(`/admin/categories/${categoryId}`, { method: 'DELETE', token: editor })).status, 403);
  const reset = (code, password) => call('/auth/reset-with-code', { method: 'POST', body: { username: 'editor1', code, password } });
  const done = await reset(changed.data.recoveryCode, 'yeni-parola-45678');
  assert.equal(done.status, 200);
  assert.ok(done.data.recoveryCode);
  assert.equal((await reset(changed.data.recoveryCode, 'baska-parola-4567')).status, 401);
  assert.equal((await call('/auth/me', { token: editor })).status, 401);
  assert.equal((await call(`/admin/users/${made.data.id}/reset-password`, { method: 'POST', token: admin, body: { password: 'sifirlanan-parola' } })).status, 200);
  assert.equal((await login('editor1', 'sifirlanan-parola')).data.user.mustChangePassword, true);
  assert.equal((await call(`/admin/users/${made.data.id}`, { method: 'PUT', token: admin, body: { isActive: false } })).status, 200);
  assert.equal((await login('editor1', 'sifirlanan-parola')).status, 401);
});

test('5 hatalı denemede hesap kilitlenir; geçmiş kaydı tutulur', async () => {
  await call('/admin/users', { method: 'POST', token: admin, body: { username: 'kilit', role: 'EDITOR', password: 'baska-deneme-1234' } });
  for (let i = 0; i < 5; i++) await login('kilit', 'yanlis');
  assert.equal((await login('kilit', 'baska-deneme-1234')).status, 401);
  const audit = (await call('/admin/audit-logs', { token: admin })).data;
  assert.ok(audit.some((a) => a.action === 'Başarısız giriş' && a.username === 'kilit'));
  assert.doesNotMatch(JSON.stringify(audit), /baska-deneme/);
});

test('uygulama veritabanı kullanıcısı tablo oluşturamaz', () => {
  assert.throws(() => execSync('docker compose exec -T db psql -U mestar_app -d mestar_test -v ON_ERROR_STOP=1 -c "create table x(a int)"', { cwd: '..', stdio: 'pipe' }));
});

test('zayıf parola reddedilir', async () => {
  for (const password of ['parolaparola', 'aaaaaaaaaaaaaa', '123456789012', 'zayifkisi-2026!']) {
    const res = await call('/admin/users', { method: 'POST', token: admin, body: { username: 'zayifkisi', role: 'EDITOR', password } });
    assert.equal(res.status, 400, password);
  }
});

test('yönetim ve oturum yanıtları önbelleğe alınmaz', async () => {
  const res = await fetch(`${base}/admin/products`, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('oturum 30 günden uzun yenilenemez', async () => {
  const s = await login('admin', 'kalici-parola-123');
  psql(`UPDATE "RefreshToken" SET "sessionStartedAt" = now() - interval '31 days' WHERE "revokedAt" IS NULL;`, 'mestar_test');
  assert.equal((await call('/auth/refresh', { method: 'POST', cookie: s.cookie })).status, 401);
});

test('uygulama kullanıcısı işlem geçmişini ve migration tablosunu değiştiremez', () => {
  const app = (sql) => () => execSync('docker compose exec -T db psql -U mestar_app -d mestar_test -v ON_ERROR_STOP=1 -q', { cwd: '..', input: sql, stdio: 'pipe' });
  assert.throws(app('DELETE FROM "AuditLog";'), /permission denied/);
  assert.throws(app(`UPDATE "AuditLog" SET action = 'x';`), /permission denied/);
  assert.throws(app('SELECT * FROM "_prisma_migrations";'), /permission denied/);
  assert.doesNotThrow(app('SELECT count(*) FROM "AuditLog";'));
});
