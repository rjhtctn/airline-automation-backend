# Airline Automation Backend

Node.js + Express.js + JavaScript + MySQL + Prisma + Redis + BullMQ ile gelistirilmis havayolu otomasyonu backend API projesi.

## Teknolojiler

- Node.js, Express.js, JavaScript
- MySQL, Prisma ORM
- Redis, BullMQ
- JWT access token ve refresh token
- SMTP email gonderimi, Nodemailer
- bcryptjs, Zod, Swagger / OpenAPI
- MySQL ve Redis icin manuel Docker servisleri
- Winston, Morgan, Helmet, CORS, express-rate-limit
- Jest

## Servisler ve Portlar

- Backend API: `3000`
- Swagger UI: `http://localhost:3000/api-docs`
- MySQL: `3306`
- Redis: `6379`
- Prisma Studio: `5555`, istege bagli
- Frontend CORS origin: `http://localhost:5173`

## Kurulum

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

Worker icin ayri terminal:

```bash
npm run worker
```

## MySQL ve Redis Servisleri

MySQL:

```bash
docker run -d \
  --name airline_mysql \
  -e MYSQL_ROOT_PASSWORD=root \
  -e MYSQL_DATABASE=airline_db \
  -p 3306:3306 \
  mysql:8.4
```

Redis:

```bash
docker run -d \
  --name airline_redis \
  -p 6379:6379 \
  redis:7-alpine
```

Backend dev container icinden calisiyorsa `.env` baglantilari:

```env
DATABASE_URL="mysql://root:root@host.docker.internal:3306/airline_db"
REDIS_URL="redis://host.docker.internal:6379"
```

Backend host makinede calisiyorsa `localhost` da kullanilabilir; dev container icinde calisirken `host.docker.internal` kullanilmalidir.

Servis kontrolleri:

```bash
docker exec -it airline_mysql mysqladmin ping -h localhost -proot
docker exec -it airline_redis redis-cli ping
```

## Ortam Degiskenleri

```env
NODE_ENV=development
PORT=3000
DATABASE_URL="mysql://root:root@host.docker.internal:3306/airline_db"
REDIS_URL="redis://host.docker.internal:6379"
JWT_ACCESS_SECRET="access_secret_change_me"
JWT_REFRESH_SECRET="refresh_secret_change_me"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="7d"
BCRYPT_SALT_ROUNDS=10
CORS_ORIGIN="http://localhost:5173"
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="smtp_user"
SMTP_PASS="smtp_password"
MAIL_FROM="Airline Automation"
```

`NODE_ENV=production` iken default JWT secret degerleri kabul edilmez; `JWT_ACCESS_SECRET` ve `JWT_REFRESH_SECRET` mutlaka guclu, ozel degerlerle degistirilmelidir. Production ortaminda SMTP ayarlari da zorunludur.

Migration ve seed manuel calistirilir:

```bash
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
```

## Seed Verileri

Admin kullanici:

```text
email: admin@airline.com
password: Admin123
```

Yolcu kullanici:

```text
email: passenger@airline.com
password: Passenger123
```

Seed kullanicilari email dogrulanmis kabul edilir. Seed ayrica `IST`, `ESB`, `ADB`, `AYT` havaalanlarini, `Airbus A320`, `Boeing 737` ucaklarini, otomatik koltuklari ve ileri tarihli ornek ucuslari olusturur.

## ID ve Token Notlari

Tum entity id alanlari UUID string olarak uretilir; sirali integer id kullanilmaz. Request body ve path parametrelerinde id alanlarini tirnakli UUID string olarak gonder.

JWT payload minimum tutulur: `sub`, `jti`, `typ`, `iat`, `exp`. Email ve role token icinde tasinmaz. Auth middleware token'daki `sub` ile kullaniciyi MySQL'den okur; `isActive` ve role kontrolu guncel DB kaydina gore yapilir. Redis kullanici kaydi icin degil, token registry/blacklist, refresh token ve OTP/seat lock icin kullanilir.

## Endpoint Ozeti

- Auth: `POST /api/auth/register`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification-email`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/refresh-token`, `POST /api/auth/logout`
- Users: `GET /api/users/profile`, `PUT /api/users/profile`, `GET /api/users`, `POST /api/users/admins`, `PATCH /api/users/:id/status`
- Airports: `GET /api/airports`, `GET /api/airports/:id`, `POST /api/airports`, `PUT /api/airports/:id`, `DELETE /api/airports/:id`
- Aircrafts: `GET /api/aircrafts`, `GET /api/aircrafts/:id`, `POST /api/aircrafts`, `PUT /api/aircrafts/:id`, `DELETE /api/aircrafts/:id`
- Seats: `GET /api/seats/aircraft/:aircraftId`, `GET /api/seats/available/:flightId`, `POST /api/seats/lock`, `POST /api/seats/unlock`
- Flights: `GET /api/flights`, `GET /api/flights/:id`, `POST /api/flights/search`, `POST /api/flights`, `PUT /api/flights/:id`, `PATCH /api/flights/:id/status`, `DELETE /api/flights/:id`
- Reservations: `POST /api/reservations`, `GET /api/reservations/my`, `GET /api/reservations`, `GET /api/reservations/code/:reservationCode`, `GET /api/reservations/:id`, `DELETE /api/reservations/:id`
- Payments: `POST /api/payments/pay`, `GET /api/payments`, `POST /api/payments/refund/:reservationId`
- Tickets: `GET /api/tickets/my`, `GET /api/tickets`, `GET /api/tickets/:ticketNumber`, `DELETE /api/tickets/:id`
- CheckIns: `POST /api/checkins`, `GET /api/checkins/boarding-pass/:ticketId`, `DELETE /api/checkins/:ticketId`
- Notifications: `GET /api/notifications/my`, `PATCH /api/notifications/:id/read`
- Reports: `GET /api/reports/dashboard`, `GET /api/reports/sales`, `GET /api/reports/flight-occupancy`
- Audit Logs: `GET /api/audit-logs`

## Kritik Business Kurallari

- Ayni email ile ikinci kullanici kayit olamaz.
- Sistemdeki id alanlari UUID'dir; sirali id uretilmez.
- Yeni kayit olan kullanici email dogrulamadan login olamaz.
- Pasif kullanici login olamaz.
- Pasif kullanici auth gerektiren endpointleri kullanamaz; access token henuz expire olmamis olsa bile middleware seviyesinde engellenir.
- Admin kendi hesabini pasif edemez.
- Admin `POST /api/users/admins` ile yeni admin kullanici olusturabilir; bu endpoint public register akisini etkilemez.
- Sifre sifirlama OTP kodu Redis uzerinde 10 dakika gecerlidir ve tek kullanimliktir.
- Email dogrulama OTP kodu Redis uzerinde 10 dakika gecerlidir ve tek kullanimliktir.
- OTP kodlari 6 hanelidir, response DTO icinde donmez ve yalnizca SMTP email ile gonderilir.
- Email dogrulama basarili olunca kullaniciya hos geldiniz / email dogrulandi bilgi maili gonderilir.
- Sifre sifirlama basarili olunca kullaniciya sifreniz degistirildi bilgi maili gonderilir.
- Basari sonrasi bilgi mailleri OTP veya link icermez; gonderim hatasi dogrulama ya da sifre degisimi islemini geri almaz.
- Kalkis ve varis havaalani ayni olamaz.
- Gecmis tarihli ucus olusturulamaz.
- Varis zamani kalkistan once olamaz.
- Ayni ucak cakisan saatlerde iki ucusa atanamaz.
- `CANCELLED` ucusa rezervasyon yapilamaz.
- `COMPLETED` ucus guncellenemez.
- Rezervasyon suresi dolarsa odeme yapilamaz.
- Gercek odeme saglayicisi yoktur; kart numarasi Luhn kurali, SKT, CVV ve isim soyisim format olarak dogrulanir.
- Kart bilgileri veritabaninda saklanmaz; validation'dan gecen odeme basarili kabul edilir.
- Odeme basarili olmadan bilet olusmaz.
- Odeme basarili olursa her yolcu icin ayri bilet olusur.
- Kullanici sadece kendi rezervasyon, bilet ve bildirimlerini gorebilir.
- Admin tum kayitlari gorebilir.

## Koltuk Mantigi

`Seat` fiziksel koltuktur. Koltuk uzerinde `AVAILABLE`, `LOCKED`, `OCCUPIED` gibi ucusa ozel durum tutulmaz.

Koltuk durumu `flightId` bazli hesaplanir:

- `CheckIn` varsa `OCCUPIED`
- Redis uzerinde gecici secim varsa `LOCKED`
- Ikisi de yoksa `AVAILABLE`

Ayni `flightId` icinde ayni `seatId` ikinci kez kullanilamaz. Bu nedenle Prisma modelinde `CheckIn` icin:

```prisma
@@unique([flightId, seatId])
```

Farkli `flightId` degerlerinde ayni fiziksel `seatId` tekrar kullanilabilir.

## Refresh Token Kurali

`POST /api/auth/refresh-token` endpointinde frontend body icinde refresh token, header icinde suresi gecmis son access token gonderir. Access token henuz expire olmadiysa refresh istegi reddedilir. Basarili refresh sonrasi eski refresh token revoke edilir ve gonderilen access token blacklist'e alinir. Revoke edilmis bir refresh token tekrar kullanilirsa guvenlik nedeniyle kullaniciya ait tum refresh tokenlar ve kayitli access tokenlar revoke edilir.

```http
Authorization: Bearer EXPIRED_ACCESS_TOKEN
```

```json
{
  "refreshToken": "REFRESH_TOKEN"
}
```

## Odeme Kart Bilgileri

`POST /api/payments/pay` endpointinde kart bilgileri sadece format dogrulamasi icin kullanilir ve veritabaninda saklanmaz.

```json
{
  "reservationId": "RESERVATION_ID",
  "paymentMethod": "CREDIT_CARD",
  "cardNumber": "4242 4242 4242 4242",
  "expiryDate": "12/2028",
  "cvv": "123",
  "cardHolderName": "Rojhat Cetin"
}
```

## Email Dogrulama ve Sifre Sifirlama

Yeni kayit sonrasi response token donmez; kullanici SMTP inbox'ina gelen 6 haneli OTP kodu ile email dogrular.
Email dogrulama basarili olunca kullaniciya ayrica hos geldiniz / email dogrulandi bilgi maili gider.

```bash
curl -X POST http://localhost:3000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"passenger@airline.com","otp":"123456"}'
```

Sifre sifirlama istegi:

```bash
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"passenger@airline.com"}'
```

Yeni sifre belirleme:

```bash
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"email":"passenger@airline.com","otp":"654321","newPassword":"NewPass123"}'
```

Sifre basariyla degistirilirse kullaniciya bilgi maili gonderilir. Bu bilgi mailinde OTP, token veya sifre yer almaz.

## Test

```bash
npm test
```

`npm test` hizli unit test setidir; gercek DB/Redis baglantisi gerektirmez.

Swagger uzerinden manuel uctan uca test rehberi:

```text
SWAGGER_MANUAL_TEST_GUIDE.md
```

HTTP route / contract integration testleri:

```bash
npm run test:http
```

Gercek Prisma + MySQL integration testleri:

```bash
npm run test:db
```

Tum test katmanlari:

```bash
npm run test:all
```

DB integration testleri ana veritabaninda calismaz. `DATABASE_URL` icindeki veritabani adi `_test` icermelidir; ornek:

```env
DATABASE_URL="mysql://root:root@host.docker.internal:3306/airline_test_db"
```

DB testleri test veritabanini temizler. Bu nedenle `airline_db` veya production veritabani ile calistirilmaz.

Manuel smoke kontrolu:

```bash
npm test
npm run test:http
npm run test:db
npm audit --omit=dev
```

Temel testler auth, flight, reservation, payment, koltuk business kurallari, HTTP route contract ve kritik DB transaction kurallarini kapsar.
