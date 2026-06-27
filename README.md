# Airline Automation Backend

Node.js + Express.js + JavaScript + MySQL + Prisma + Redis + BullMQ ile geliştirilmiş havayolu otomasyonu backend API projesi.

## Teknolojiler

- **Core**: Node.js, Express.js, JavaScript
- **Veritabanı & ORM**: MySQL, Prisma
- **Önbellek & Kuyruk**: Redis, BullMQ
- **Güvenlik**: JWT (Access & Refresh Tokens), bcryptjs, Helmet, express-rate-limit, CORS
- **Doğrulama & Hata Yönetimi**: Zod, global error handler
- **E-posta**: Nodemailer, SMTP (OTP ve Bildirimler)
- **Loglama**: Winston, Morgan
- **Test**: Jest, Supertest
- **Belgelendirme**: Swagger / OpenAPI

## Servisler ve Portlar

- **Backend API**: `3000`
- **Swagger UI**: `http://localhost:3000/api-docs`
- **MySQL**: `3306`
- **Redis**: `6379`
- **Prisma Studio**: `5555` (İsteğe bağlı)
- **Frontend CORS Origin**: `http://localhost:5173`

## Kurulum ve Başlatma

Öncelikle bağımlılıkları kurun:
```bash
npm install
```

Prisma istemcisini oluşturun ve veritabanını güncelleyin:
```bash
npx prisma generate
npx prisma db push --force-reset
npm run prisma:seed
```

Geliştirme sunucusunu başlatın:
```bash
npm run dev
```

Kuyruk (Queue) işlemleri için (E-posta gönderimi vb.) ayrı bir terminalde worker'ı başlatın:
```bash
npm run worker
```

## Docker Servisleri (MySQL & Redis)

Projeyi Docker Dev Container dışında manuel ayaklandırmak isterseniz:

**MySQL:**
```bash
docker run -d --name airline_mysql -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=airline_db -p 3306:3306 mysql:8.4
```

**Redis:**
```bash
docker run -d --name airline_redis -p 6379:6379 redis:7-alpine
```

`.env` dosyanızdaki bağlantılar:
```env
# Host makinede çalışıyorsanız:
DATABASE_URL="mysql://root:root@localhost:3306/airline_db"
REDIS_URL="redis://localhost:6379"

# Docker container içinden bağlanıyorsanız:
DATABASE_URL="mysql://root:root@host.docker.internal:3306/airline_db"
REDIS_URL="redis://host.docker.internal:6379"
```

## Ortam Değişkenleri (.env)

```env
NODE_ENV=development
PORT=3000
DATABASE_URL="mysql://root:root@host.docker.internal:3306/airline_db"
REDIS_URL="redis://host.docker.internal:6379"

# JWT Ayarları
JWT_ACCESS_SECRET="access_secret_change_me"
JWT_REFRESH_SECRET="refresh_secret_change_me"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="7d"

BCRYPT_SALT_ROUNDS=10
CORS_ORIGIN="http://localhost:5173"

# SMTP E-Posta Ayarları
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="smtp_user"
SMTP_PASS="smtp_password"
MAIL_FROM="Airline Automation <noreply@airline.com>"
```
*Not: Production ortamında varsayılan secret değerleri sistem tarafından reddedilir.*

## İş Kuralları ve Mimari

### Koltuk Seçimi ve Sınıf Yükseltme (Upgrade) Mantığı
1. **Rezervasyon (Booking)**: Rezervasyon oluşturulurken yolcudan koltuk sınıfı (Economy, Business vs.) alınmaz. Biletler standart taban fiyat üzerinden **`ECONOMY`** olarak oluşturulur.
2. **Koltuk Haritası**: Uçuştaki fiziksel koltuklar `CheckIn` kaydı varsa dolu (`OCCUPIED`), Redis'te geçici bir seçim varsa kilitli (`LOCKED`), ikisi de yoksa boş (`AVAILABLE`) sayılır.
3. **Check-In ve Upgrade**: Yolcu Check-in işlemi sırasında koltuk haritasından istediği koltuğu seçebilir. Eğer yolcu `BUSINESS` veya `FIRST_CLASS` bir koltuk seçerse, sistem mevcut bilet sınıfı ile yeni sınıf arasındaki **fiyat farkını** anlık hesaplar. Check-in sırasında bu fark kredi kartı ile tahsil edilir. Ödeme başarılı olduğunda biletin `seatClass` bilgisi güncellenir ve işlem tamamlanır.

### Kimlik Doğrulama (Auth) & Token Yönetimi
- **Kayıt**: Aynı e-posta ile ikinci bir kullanıcı kayıt olamaz. Kullanıcı kayıt olduğunda hesabı pasif durumdadır ve OTP (One Time Password) ile e-posta doğrulaması yapmalıdır.
- **Token**: Sistem Refresh Token mimarisi kullanır. Süresi dolmuş Access Token ve güncel Refresh Token ile `/refresh-token` endpoint'ine istek atılarak yeni oturum alınır. Çalınan token tespitinde tüm oturumlar revoke edilir.
- **Şifre Sıfırlama**: Kullanıcıya gönderilen 6 haneli OTP kodu Redis'te 10 dakika saklanır. Kodlar güvenli şekilde e-posta ile gönderilir, API yanıtında yer almaz.

### Kısıtlamalar
- Kalkış ve varış havaalanı aynı olamaz.
- Geçmiş tarihli uçuş oluşturulamaz. Varis zamanı, kalkış zamanından önce olamaz.
- Aynı fiziksel uçak, zamanları çakışan iki farklı uçuşa atanamaz.
- `CANCELLED` (İptal Edilmiş) uçuşa rezervasyon yapılamaz. `COMPLETED` (Tamamlanmış) uçuşlar üzerinde değişiklik yapılamaz.
- Rezervasyon için verilen süre (Örn: 2 saat) dolduğunda sistem rezervasyonu otomatik düşürür.

## Testler

Test komutları hızlı bir unit test seti veya gerçek veritabanı içeren entegrasyon setleri olarak çalıştırılabilir:

```bash
# Hızlı unit testler
npm test

# HTTP route ve sözleşme testleri
npm run test:http

# Prisma & MySQL entegrasyon testleri (Ana veritabanını kullanmayın!)
npm run test:db

# Tüm test katmanları
npm run test:all
```
*Not: `test:db` komutunun çalışması için `.env` dosyasındaki veritabanı isminde `_test` ifadesi geçmelidir (Örn: `airline_test_db`). Aksi halde yanlışlıkla üretim verisi silinebilir.*
