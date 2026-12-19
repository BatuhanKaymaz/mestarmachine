import { config } from 'dotenv';

config({ path: ['../.env'], quiet: true }); // Docker'da değerler ortamdan gelir

function required(name: string, min = 1) {
  const value = process.env[name] ?? '';
  if (value.length < min) throw new Error(`Ortam değişkeni eksik ya da zayıf: ${name} (en az ${min} karakter)`);
  return value;
}

export const env = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET', 32),
  internalKey: required('INTERNAL_API_KEY', 32),
  origins: required('PUBLIC_ORIGIN').split(','),
  uploadDir: process.env.UPLOAD_DIR ?? './uploads',
  port: Number(process.env.PORT ?? 4000),
  production: process.env.NODE_ENV === 'production',
  loginLimit: Number(process.env.LOGIN_LIMIT ?? 10),
  globalLimit: Number(process.env.GLOBAL_LIMIT ?? 120),
};
