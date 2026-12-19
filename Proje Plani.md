# MestarMachine Tanıtım Sitesi: Proje Planı

Fiyatsız ürün tanıtım sitesi ve güvenli bir yönetici paneli. Bu belge mimariyi, güvenlik kararlarını, veri modelini ve kurulum adımlarını anlatır. İçinde kod yoktur.

## 1. Kararlar

| Konu | Seçim |
|---|---|
| Front-end | Next.js (React + TypeScript), vitrin ve panel tek uygulamada |
| Diller | Türkçe (varsayılan) ve İngilizce |
| SEO / render | Vitrin sunucu tarafında render edilir (SSR) |
| Back-end | Node.js + NestJS (TypeScript) |
| ORM | Prisma (sorgular parametreli, SQL injection riski yok) |
| Veritabanı | PostgreSQL 16 |
| Firma / site adı | MestarMachine |
| Ürün | Simit üretim hattı: Kestart makinesi, Simit bağlama makinesi, Simit sulama susamlama makinesi |
| İletişim | 0505 016 61 16 (WhatsApp), mustafaerenyildiz61@gmail.com |
| Sunucu | Oracle Cloud Always Free (ARM Ampere, Ubuntu) |
| Çalıştırma | Docker Compose |
| Reverse proxy | Caddy (otomatik HTTPS) |

Not: Oracle ücretsiz ARM sunucu arm64'tür. Seçilen tüm imajlar ve paketler arm64 destekler.

## 2. Site yapısı

### Vitrin (herkese açık)
Vitrin sadedir: ana sayfa, simit üretim hattı (makine listesi ve makine sayfaları), iletişim. Kurumsal / Hakkımızda sayfası yok. Kategori filtresi ve arama gerekmedikçe yapılmaz.
- **Ana sayfa:** Kısa tanıtım, öne çıkan ürünler, kategoriler, firma rakamları (kuruluş yılı, üretim kapasitesi, sertifikalar), iletişim çağrısı.
- **Ürünler:** Kategori filtresi, arama, sayfalama.
- **Ürün detayı:** Görsel galerisi, özet, açıklama, teknik özellikler tablosu, "Teklif iste" butonu.
- **İletişim:** Yalnız iletişim bilgileri (telefon, e-posta, adres). Form ve harita yok.
- **Fiyat hiçbir yerde gösterilmez ve veritabanında fiyat alanı yoktur.** Fiyat yerine "Teklif iste" butonu ziyaretçiyi iletişim bilgilerine götürür; e-posta bağlantısının konusuna ürün adı ve kodu yazılır.

### Yönetim paneli (`/yonetim`)
- Giriş ekranı
- Gösterge paneli (ürün sayısı, taslaklar, eksik çeviriler)
- Ürün listesi: ekleme, düzenleme, silme, yayında/taslak, öne çıkarma
- Ürün formu: ad, kod, kategori, özet, açıklama, görseller (yükleme ve sıralama), teknik özellikler (dinamik "etiket / değer" satırları)
- Kategori yönetimi
- Kullanıcı yönetimi (yalnız ADMIN)
- İşlem geçmişi (audit log, yalnız ADMIN)

### Diller (Türkçe + İngilizce)
- Vitrin adresleri dil önekli: `/tr/urunler/:slug`, `/en/products/:slug`. `/` adresi `/tr`'ye yönlenir (tarayıcı diline göre otomatik yönlendirme yok).
- Panelden girilen içerik (ürün, kategori, özellik, görsel alt metni) iki dil için ayrı saklanır. Ürün kodu ve görseller ortaktır.
- Sabit metinler (menü, form etiketleri) kod içindeki dil dosyalarında tutulur, panelden düzenlenmez.
- Yayın kuralı: Türkçe alanlar zorunlu, İngilizce isteğe bağlı. İngilizcesi doldurulmamış ürün İngilizce sitede **görünmez**. İngilizce adreste Türkçe içerik gösterilmez.
- Aynı kural kategoriler için de geçerlidir. Kategorisinin İngilizcesi olmayan ürün İngilizce sitede listelenmez.
- Yönetim paneli yalnız Türkçedir. Ürün ve kategori formlarında TR / EN sekmeleri bulunur, eksik çeviri listede işaretlenir.

### SEO
- Her istekte sunucu tarafı render: panelde yapılan değişiklik hemen görünür, yeniden derleme gerekmez.
- Ürün ve kategori başına, dile göre başlık ve açıklama, temiz slug.
- `hreflang` (tr, en, x-default = tr) ve `canonical` etiketleri. Çevirisi olmayan sayfa için İngilizce bağlantı verilmez.
- `sitemap.xml` (dil eşlemeleriyle) ve `robots.txt` Next.js tarafından veritabanındaki güncel veriden üretilir.
- Ürün sayfalarında `Product` yapılandırılmış verisi (fiyat alanı olmadan).

### Değerlendirilen SEO seçenekleri
| Seçenek | Artı / eksi | Karar |
|---|---|---|
| React + Vite, derleme sırasında ön-render | Basit sunum; her ürün değişikliğinde yeniden derleme gerekir | Elendi |
| Next.js, statik üretim + yeniden doğrulama (ISR) | Çok hızlı; sıkı CSP (nonce) ile birlikte kullanılamaz, ek yenileme ucu gerekir | Elendi |
| **Next.js, her istekte SSR** | Güncel içerik, sıkı CSP korunur; istek başına biraz daha fazla işlem | **Seçildi** (bu ölçekte yük sorun değil) |

## 3. Tasarım yönü (yapay zeka görünümünden kaçınmak)

Hedef: Gerçek bir üretici firmanın kurumsal sitesi gibi görünmek.

- Referans: Siemens, Bosch, Festo, Schneider gibi üretici sitelerinin sadeliği, ızgara düzeni ve teknik ciddiyeti. Birebir kopya yok, yalnızca yaklaşım.
- **Renk:** Beyaz ve açık gri zemin, koyu grafit yazı, tek bir vurgu rengi (güvenlik turuncusu ya da kurumsal mavi). Mor-mavi gradyan, parlayan kartlar, cam efekti kullanılmaz.
- **Tipografi:** IBM Plex Sans veya Inter. Yazı tipi sunucudan kendi alan adımızdan yüklenir (Google Fonts yok).
- **Düzen:** Net 12 kolonluk ızgara, ince çizgilerle ayrılmış bölümler, köşeleri az yuvarlak kartlar, büyük ve gerçek fotoğraflar.
- **Fotoğraf:** Stok illüstrasyon ya da yapay görsel yok. Firmanın kendi tesis ve ürün fotoğrafları kullanılır. Fotoğraf yoksa nötr gri yer tutucu konur.
- **Teknik tablolar:** Ürün özellikleri tablo olarak, mono rakam hizalamasıyla gösterilir.
- **Hareket:** Yalnızca sade geçişler, abartılı animasyon yok.
- **Erişilebilirlik:** Kontrast WCAG AA, klavye ile gezinme, anlamlı alt metinler.
- **Mobil:** Önce mobil, sonra masaüstü.
- **SEO:** Ayrıntılar Bölüm 2'de.

## 4. Mimari

```
İnternet
   │  443/80
   ▼
Caddy (HTTPS, güvenlik başlıkları, gzip)
   ├── /            → Next.js (Node konteyneri: vitrin SSR + panel)
   ├── /api/*       → NestJS API
   └── /uploads/*   → Yüklenen görseller (API ya da statik klasör)
                          │
                          ▼
                    PostgreSQL (yalnız iç ağ, dışarı kapalı)
```

- Tek alan adı altında çalışır, bu yüzden üretimde CORS gerekmez ve refresh çerezi `SameSite=Strict` olabilir.
- PostgreSQL portu sunucuda dışarı açılmaz, yalnızca Docker iç ağından erişilir.
- Next.js veritabanına doğrudan bağlanmaz. Vitrin verisini iç ağ üzerinden API'nin herkese açık uçlarından alır.

## 5. Veri modeli (PostgreSQL)

| Tablo | Önemli alanlar |
|---|---|
| `User` | id (uuid), username (tekil), name, passwordHash (argon2id), role (ADMIN / EDITOR), recoveryCodeHash, isActive, failedLogins, lockedUntil, lastLoginAt |
| `RefreshToken` | id, userId, familyId, tokenHash (SHA-256, tekil), expiresAt, revokedAt, userAgent, ip |
| `Category` | id, sortOrder |
| `CategoryTranslation` | categoryId, locale (TR / EN), name, slug, description, seoTitle, seoDescription |
| `Product` | id, code, status (DRAFT / PUBLISHED), featured, sortOrder, categoryId |
| `ProductTranslation` | productId, locale, name, slug, summary, description, seoTitle, seoDescription |
| `ProductImage` | id, productId, file, thumb, sortOrder |
| `ProductImageTranslation` | imageId, locale, alt |
| `ProductSpec` | id, productId, sortOrder |
| `ProductSpecTranslation` | specId, locale, label, value |
| `AuditLog` | id, userId, action, entity, entityId, meta (JSON), ip, createdAt |

Kurallar:
- Birincil anahtarlar UUID (tahmin edilebilir sıralı kimlik yok).
- Çeviri tablolarında (kayıt, locale) tekildir. Ürün ve kategori slug'ları (locale, slug) çiftinde tekildir. Ana kayıt silinince çevirileri de silinir.
- İngilizce panelde boş bırakılan özellik değeri için Türkçe değer kopyalanabilir (sayısal değerler çoğu zaman aynıdır).
- Kategoriye bağlı ürün varken kategori silinemez (`Restrict`).
- Ürün silinince görselleri ve özellikleri de silinir (`Cascade`), diskteki dosyalar da temizlenir.
- Sık sorgulanan alanlara indeks konur (status+featured, categoryId, createdAt).
- Şema değişiklikleri yalnızca Prisma migration dosyalarıyla yapılır. Üretimde `migrate deploy` kullanılır.

## 6. API tasarımı

**Herkese açık** (`/api/public`, tüm `GET` uçları `locale=tr|en` alır)
- `GET /categories`
- `GET /products?category=&q=&page=` (yalnızca PUBLISHED)
- `GET /products/featured`
- `GET /products/:slug`
- `GET /sitemap-data` (sitemap üretimi için slug listesi)

**Kimlik doğrulama** (`/api/auth`)
- `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /change-password`, `POST /reset-with-code`, `POST /recovery-code`

**Yönetim** (`/api/admin`, JWT zorunlu, rol kontrollü)
- `products`: listele, oluştur, güncelle, sil, görsel yükle / sil / sırala
- `categories`: listele, oluştur, güncelle, sil (silme yalnız ADMIN)
- `users`: listele, oluştur, pasifleştir, parola sıfırla (yalnız ADMIN)
- `audit-logs`: listele (yalnız ADMIN)
- `GET /api/health`: sağlık kontrolü (hassas bilgi içermez)

## 7. Güvenlik (en önemli bölüm)

### 7.1 Kimlik doğrulama ve oturum
- Parolalar **argon2id** ile hash'lenir. Düz parola hiçbir yerde saklanmaz ve loglanmaz.
- **Access token:** JWT, ömrü 15 dakika, algoritma sabit (HS256), gizli anahtar en az 32 karakter. Front-end belleğinde tutulur, `localStorage`'a yazılmaz (XSS ile çalınmasını zorlaştırır).
- **Refresh token:** Rastgele 256 bit, `HttpOnly`, `Secure`, `SameSite=Strict`, yalnızca `/api/auth` yoluna gönderilir. Veritabanında yalnızca SHA-256 hash'i tutulur.
- **Rotasyon ve yeniden kullanım tespiti:** Her yenilemede token değişir. Eski bir token tekrar kullanılırsa o oturum ailesinin tamamı iptal edilir.
- Çıkışta ve parola değişiminde ilgili refresh token'lar iptal edilir.
- **Hesap kilidi:** 5 başarısız denemeden sonra 15 dakika kilit. IP başına ayrıca hız sınırı.
- **Kullanıcı numaralandırma engeli:** Hatalı kullanıcı adı ve hatalı parola aynı mesajı ve benzer süreyi döndürür.
- Güçlü parola kuralı (en az 12 karakter), ilk kurulumda zorunlu parola belirleme.
- Giriş **kullanıcı adı ve parola** ile yapılır, kullanıcılar için e-posta tutulmaz. Kullanıcı adı küçük harfe çevrilerek saklanır. E-postayla parola sıfırlama yoktur, yerine **kurtarma kodu** kullanılır (aşağıda). Kodu da kaybeden EDITOR parolasını ADMIN sıfırlar; ADMIN parolası sunucudaki bir betikle sıfırlanır. Sıfırlama, o kullanıcının açık oturumlarını iptal eder.
- **Kurtarma kodu:** İlk parola belirlemede rastgele, en az 80 bitlik bir kod üretilir ve yalnız bir kez gösterilir. Veritabanında yalnız hash'i tutulur. "Şifremi unuttum" ekranında kullanıcı adı + kod + yeni parola istenir. Kod tek kullanımlıktır; kullanılınca yenisi gösterilir ve açık oturumlar iptal edilir. Deneme sayısı IP ve kullanıcı adı başına sınırlıdır, hata mesajı her durumda aynıdır, kullanım işlem geçmişine yazılır. Kullanıcı, mevcut parolasını girerek yeni kod üretebilir.
- İsteğe bağlı sonraki adım: yönetici hesapları için TOTP ile iki adımlı doğrulama.

### 7.2 Yetkilendirme
- Her yönetim ucunda JWT guard + rol guard. Varsayılan "kapalı": guard olmayan uç yönetim alanında bulunmaz.
- Roller: **ADMIN** (her şey), **EDITOR** (ürün ve kategori ekleme / düzenleme).
- Pasif kullanıcının token'ı, süresi dolmasa bile reddedilir (her istekte kullanıcı durumu kontrol edilir).

### 7.3 Girdi doğrulama
- Her DTO için `class-validator`. Global `ValidationPipe`: `whitelist` ve `forbidNonWhitelisted` açık, bilinmeyen alanlar reddedilir.
- Tüm metin alanlarında uzunluk sınırı, kullanıcı adı ve slug biçim kontrolü, özellik satırı sayısı sınırı (ör. en çok 50).
- JSON gövde sınırı küçük tutulur (ör. 100 KB).
- SQL injection: Prisma parametreli sorgular kullanır, ham SQL yazılmaz.
- Açıklamalar **düz metin** saklanır. React çıktıyı otomatik kaçışlar, HTML basılmaz. Zengin metin gerekirse sunucu tarafında temizleyici (sanitizer) eklenir.

### 7.4 Dosya yükleme
- Yalnızca JPEG, PNG, WebP. Uzantıya ya da istemcinin bildirdiği MIME tipine güvenilmez; dosyanın gerçek içeriği (sharp ile) doğrulanır.
- Boyut sınırı (ör. 5 MB), istek başına tek dosya, ürün başına en çok görsel sayısı sınırı.
- Görsel yeniden kodlanır (WebP), EXIF ve gömülü veri silinir, en büyük genişlik sınırlanır, küçük resim üretilir.
- Dosya adı sunucuda rastgele UUID ile verilir. Kullanıcının verdiği ad yol olarak kullanılmaz (path traversal yok).
- Yükleme klasöründe betik çalıştırılmaz, `X-Content-Type-Options: nosniff` gönderilir.
- SVG kabul edilmez.

### 7.5 HTTP ve ağ
- **HTTPS zorunlu** (Caddy otomatik sertifika alır, HTTP'yi yönlendirir), HSTS.
- Helmet ve Caddy ile: `Content-Security-Policy` (yalnız kendi alan adı; Next.js satır içi betikleri için her istekte üretilen nonce, CSP'yi Next.js ayarlar), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`.
- `X-Powered-By` kapalı, hata yanıtlarında yığın izi ve iç ayrıntı yok.
- **Hız sınırı** (`@nestjs/throttler`): genel ve giriş için ayrı sınırlar.
- **CSRF:** Access token `Authorization` başlığında gittiği için etkilenmez. Çerez kullanan `refresh` ve `logout` uçlarında `SameSite=Strict` + `Origin` başlığı kontrolü.
- CORS üretimde kapalı (aynı alan adı), geliştirmede yalnız yerel adres.
- Vitrinin sunucu tarafı istekleri tek bir iç IP'den gelir. Next.js bu isteklere gizli bir anahtar başlığı (`X-Internal-Key`, `.env` içinde) ekler ve yalnız bu anahtarı taşıyan herkese açık `GET` istekleri hız sınırından muaf tutulur. Caddy, dışarıdan gelen isteklerde bu başlığı siler. Muafiyet IP adresine bakılarak verilmez.
- Caddy arkasında doğru istemci IP'si için güvenilen proxy yapılandırması (hız sınırı ve log için).

### 7.6 Veritabanı
- Uygulama için ayrı, **asgari yetkili** kullanıcı. Superuser kullanılmaz.
- Port dışarı kapalı, yalnızca iç Docker ağı.
- Güçlü rastgele parola, `.env` dosyasında. Düzenli yedek (Bölüm 9).
- İstenirse bağlantı TLS ile yapılır (aynı makinede iç ağ olduğu için isteğe bağlı).

### 7.7 Sır yönetimi ve altyapı
- Sırlar (`DATABASE_URL`, `JWT_SECRET`, parolalar) yalnızca `.env` dosyasında, repoya girmez (`.gitignore`). Örnek için `.env.example`.
- Başlangıçta ortam değişkenleri doğrulanır, eksik ya da zayıf sır varsa uygulama açılmaz.
- Docker konteynerleri root olmayan kullanıcıyla çalışır, salt okunur dosya sistemi mümkün olduğunca, gereksiz yetki yok.
- Bağımlılıklar: `npm audit` ve Dependabot / Renovate, kilit dosyası (`package-lock.json`) repoda.
- **Audit log:** Giriş, başarısız giriş, ürün / kategori değişiklikleri, kullanıcı değişiklikleri kayıt altına alınır (kim, ne, ne zaman, hangi IP).
- Loglarda parola, token ve kişisel veri maskelenir.

### 7.8 Front-end tarafı
- Kullanıcı verisi hiçbir yerde `dangerouslySetInnerHTML` ile basılmaz.
- Yönetim rotaları istemci tarafında korunur, ama asıl koruma her zaman API'dedir.
- Yönetim sayfaları arama motorlarına kapalı (`noindex`), `robots.txt` içinde de engelli.

## 8. Klasör yapısı (hedef)

```
endustri-site/
├── backend/
│   ├── prisma/            (schema, migrations)
│   ├── src/
│   │   ├── auth/          (giriş, token, guard)
│   │   ├── users/
│   │   ├── categories/
│   │   ├── products/      (ürün, görsel, özellik)
│   │   ├── audit/
│   │   ├── common/        (filtreler, guard, yardımcılar)
│   │   └── main.ts
│   ├── scripts/           (ilk yönetici oluşturma, demo veri)
│   └── Dockerfile
├── frontend/              (Next.js)
│   ├── src/
│   │   ├── app/
│   │   │   ├── [locale]/  (vitrin sayfaları)
│   │   │   └── yonetim/   (panel, istemci tarafı, noindex)
│   │   ├── components/
│   │   ├── lib/           (API istemcisi, oturum)
│   │   ├── messages/      (tr.json, en.json)
│   │   └── styles/
│   └── Dockerfile
├── deploy/
│   ├── Caddyfile
│   └── backup.sh
├── docker-compose.yml
├── .env.example
└── README.md
```

## 9. Oracle Cloud (Always Free) kurulumu

1. **Sunucu:** Ampere A1 (ARM), Ubuntu 22.04 / 24.04, 2 OCPU ve 12 GB RAM bu iş için fazlasıyla yeter.
2. **Ağ:** VCN güvenlik listesinde yalnızca **22, 80, 443** girişine izin ver. SSH'yi mümkünse yalnızca kendi IP'nden aç.
3. **Güvenlik duvarı:** Oracle Ubuntu imajlarında iptables kuralları ayrıca düzenlenmelidir (80 ve 443'ü orada da aç). Bu sık unutulan bir adımdır.
4. **SSH:** Yalnızca anahtarla giriş, parola ile girişi kapat, root girişi kapat. `fail2ban` kur.
5. **Güncellemeler:** `unattended-upgrades` açık.
6. **Docker** ve Docker Compose kur.
7. **Alan adı:** DNS A kaydını sunucunun herkese açık IP'sine yönlendir. Caddy sertifikayı otomatik alır.
8. **Dağıtım:** Repoyu sunucuya çek, `.env` oluştur, `docker compose up -d --build`, ardından migration ve ilk yönetici oluşturma.
9. **Yedek:** Her gece `pg_dump` + yüklenen görseller klasörü, sıkıştırılıp Oracle Object Storage'a (ücretsiz katman) gönderilir. 7 günlük ve 4 haftalık saklama. Geri yükleme en az bir kez denenmelidir.
10. **İzleme:** UptimeRobot gibi ücretsiz bir dış izleme, sağlık ucuna bakar. Docker log döngüsü (rotation) açık.
11. **Dikkat:** Oracle ücretsiz katmanda uzun süre kullanılmayan örnekler geri alınabilir. Düzenli kullanım ve yedek bu riski azaltır.

## 10. Geliştirme aşamaları

| Aşama | İçerik | Çıktı |
|---|---|---|
| 1. Temel | Repo, Docker Compose, Postgres, NestJS iskeleti, ortam doğrulama | Çalışan boş API + DB |
| 2. Kimlik | Kullanıcı, giriş, token yenileme, hesap kilidi, roller, ilk yönetici betiği | Güvenli giriş |
| 3. Katalog API | Kategori, ürün, özellik, çeviriler, görsel yükleme, public uçlar | Tam API |
| 4. Yönetim paneli | Giriş, ürün ve kategori ekranları (TR / EN sekmeleri), görsel yükleme | Kullanılabilir panel |
| 5. Vitrin | Tasarım sistemi, ana sayfa, ürün listesi ve detay, iletişim bilgileri, iki dil ve SEO | Yayına yakın site |
| 6. Sertleştirme | Başlıklar, hız sınırları, audit log, bağımlılık taraması, test | Güvenlik kontrol listesi tamam |
| 7. Yayın | Oracle kurulumu, alan adı, yedek, izleme | Canlı site |

## 11. Açık sorular ve karar bekleyenler

1. **Firma bilgileri:** Ad, logo, renkler, sertifikalar, iletişim bilgileri, ürün fotoğrafları ve İngilizce metinler. Tasarımın gerçek görünmesi bunlara bağlı.
2. **Yönetici sayısı:** Tek yönetici mi, birden fazla editör mü? 2 adımlı doğrulama zorunlu olsun mu?
3. **Katalog PDF:** Ürünlere indirilebilir teknik föy (PDF) eklensin mi? Eklenecekse yükleme kuralları görsellerden ayrı yazılır.
4. **Ürün sayısı:** Yüzlerce mi, binlerce mi? Arama için Postgres tam metin araması yeterli, daha büyük ölçekte ayrı bir arama motoru gerekir.

## 12. Güvenlik kontrol listesi (yayın öncesi)

- [ ] Tüm sırlar rastgele ve güçlü, repoda yok
- [ ] Veritabanı portu dışarıdan erişilemez (dışarıdan port taraması ile doğrula)
- [ ] HTTPS ve HSTS aktif, HTTP yönlendiriyor
- [ ] Güvenlik başlıkları kontrol edildi (securityheaders.com)
- [ ] Giriş hız sınırı ve hesap kilidi denendi
- [ ] Yetkisiz kullanıcıyla her yönetim ucu denendi (401 / 403)
- [ ] EDITOR rolü ADMIN işlemlerine erişemiyor
- [ ] Sahte uzantılı / bozuk / çok büyük dosya yüklemesi reddediliyor
- [ ] `npm audit` temiz ya da bilinen risk kabul edilmiş
- [ ] Yedekten geri yükleme denendi
- [ ] Yönetim sayfaları arama motorlarına kapalı
