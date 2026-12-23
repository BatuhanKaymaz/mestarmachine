// İlk kurulum: rastgele sırlarla .env üretir (varsa dokunmaz) ve paketleri kurar.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const secret = (n) => randomBytes(n).toString('base64url');
if (!existsSync('.env')) {
  const owner = secret(24), app = secret(24);
  writeFileSync('.env', `# Gizli. Repoya girmez.
POSTGRES_PASSWORD=${owner}
APP_DB_PASSWORD=${app}
DATABASE_URL=postgresql://mestar_app:${app}@127.0.0.1:5433/mestar
MIGRATE_DATABASE_URL=postgresql://postgres:${owner}@127.0.0.1:5433/mestar
JWT_SECRET=${secret(48)}
INTERNAL_API_KEY=${secret(32)}
PUBLIC_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
PORT=4000
UPLOAD_DIR=./uploads
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Ilk-${secret(12)}
`);
  console.log('.env oluşturuldu. İlk yönetici parolası içinde (ADMIN_PASSWORD).');
}
const key = readFileSync('.env', 'utf8').match(/^INTERNAL_API_KEY=.*$/m)[0];
writeFileSync('frontend/.env.local', key + '\n');
// Geliştirme adresleri (API yönlendirmesi). Varsa dokunulmaz; git'e girmez.
if (!existsSync('frontend/.env.development')) copyFileSync('frontend/.env.development.example', 'frontend/.env.development');
for (const dir of ['backend', 'frontend']) execSync('npm install', { cwd: dir, stdio: 'inherit' });
