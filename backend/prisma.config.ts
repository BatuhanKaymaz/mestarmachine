import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

config({ path: ['../.env'], quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Şema değişiklikleri tablo sahibiyle yapılır; uygulama DATABASE_URL (yetkisi kısıtlı) kullanır.
  datasource: { url: process.env.MIGRATE_DATABASE_URL ?? '' },
});
