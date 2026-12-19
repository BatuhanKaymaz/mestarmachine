// Veritabanı + API + site. Ctrl+C ile kapanır (veritabanı arkada çalışmaya devam eder).
import { execSync, spawn } from 'node:child_process';

const run = (cmd, cwd = '.') => execSync(cmd, { cwd, stdio: 'inherit' });
try {
  run('docker compose up -d --wait db');
} catch {
  console.error('\nVeritabanı açılamadı. Docker Desktop çalışıyor mu?');
  process.exit(1);
}
run('npx prisma migrate deploy', 'backend');
run('npx nest build', 'backend');
run('node dist/seed.js', 'backend');
const start = (cmd, cwd) => spawn(cmd, { cwd, stdio: 'inherit', shell: true });
const children = [start('npx nest start --watch', 'backend'), start('npm run dev -- -p 3000 -H 127.0.0.1', 'frontend')];
for (const child of children) child.on('exit', (code) => { children.forEach((c) => c.kill()); process.exit(code ?? 0); });
