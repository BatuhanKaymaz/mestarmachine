// İlk yönetici ve başlangıç kataloğu. Tekrar çalıştırmak güvenlidir: var olanı değiştirmez.
import './common/env';
import { hashSecret } from './auth/passwords';
import { PrismaService } from './common/prisma.service';

async function main() {
  const db = new PrismaService();
  if (!(await db.user.count())) {
    const username = (process.env.ADMIN_USERNAME ?? 'admin').toLowerCase();
    const password = process.env.ADMIN_PASSWORD ?? '';
    if (password.length < 12) throw new Error('ADMIN_PASSWORD en az 12 karakter olmalı.');
    await db.user.create({ data: { username, name: 'Yönetici', role: 'ADMIN', passwordHash: await hashSecret(password) } });
    console.log(`Yönetici oluşturuldu: ${username} (ilk girişte parola değiştirilecek)`);
  }
  if (!(await db.category.count())) {
    const category = await db.category.create({
      data: { translations: { create: [{ locale: 'tr', name: 'Simit üretim hatları', slug: 'simit-uretim-hatlari' }, { locale: 'en', name: 'Simit production lines', slug: 'simit-production-lines' }] } },
    });
    const specs = [['Kapasite (adet/saat)', 'Capacity (pcs/hour)'], ['Simit gramajı (g)', 'Simit weight (g)'], ['Güç (kW)', 'Power (kW)'], ['Voltaj', 'Voltage'], ['Ölçüler (mm)', 'Dimensions (mm)'], ['Ağırlık (kg)', 'Weight (kg)']];
    const machines = [
      { code: 'MM-01', tr: ['Kestart makinesi', 'kestart-makinesi'], en: ['Kestart machine', 'kestart-machine'] },
      { code: 'MM-02', tr: ['Simit bağlama makinesi', 'simit-baglama-makinesi'], en: ['Simit forming machine', 'simit-forming-machine'] },
      { code: 'MM-03', tr: ['Simit sulama susamlama makinesi', 'simit-sulama-susamlama-makinesi'], en: ['Simit dipping and sesame coating machine', 'simit-sesame-coating-machine'] },
    ];
    for (const [order, m] of machines.entries()) {
      await db.product.create({
        data: {
          code: m.code, status: 'PUBLISHED', featured: true, sortOrder: order, categoryId: category.id,
          translations: { create: (['tr', 'en'] as const).map((locale) => ({ locale, name: m[locale][0], slug: m[locale][1] })) },
          specs: { create: specs.map(([tr, en], sortOrder) => ({ sortOrder, translations: { create: [{ locale: 'tr' as const, label: tr, value: '' }, { locale: 'en' as const, label: en, value: '' }] } })) },
        },
      });
    }
    console.log('Başlangıç kataloğu eklendi.');
  }
  await db.$disconnect();
}
void main();
