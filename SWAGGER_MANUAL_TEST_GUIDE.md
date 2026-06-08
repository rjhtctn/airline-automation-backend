# Swagger Manuel Test Rehberi

Bu rehber backend'i Swagger UI uzerinden uctan uca manuel test etmek icindir.
Sirayi bozma: once auth/token, sonra admin hazirlik, sonra passenger reservation/payment/check-in, en son admin refund/report/audit ve worker expire.

Swagger:

```text
http://localhost:3000/api-docs
```

Swagger `Authorize` kutusuna sadece `accessToken` degerini yapistir. `Bearer` yazma.

Postman/curl kullanirsan:

```http
Authorization: Bearer ACCESS_TOKEN
```

ID alanlari UUID string olarak doner. JSON body icinde tirnakli string gonder:

```json
{
  "flightId": "FLIGHT_ID",
  "seatId": "SEAT_ID"
}
```

## Hazirlik

Backend, MySQL ve Redis acik olsun. Worker expire senaryosunda ayrica worker acik olacak.

Seed kullanicilari:

```text
Admin:
email: admin@airline.com
password: Admin123

Passenger:
email: passenger@airline.com
password: Passenger123
```

Test boyunca not edecegin degerler:

```text
ADMIN_ACCESS_TOKEN
ADMIN_REFRESH_TOKEN
PASSENGER_ACCESS_TOKEN
PASSENGER_REFRESH_TOKEN
NEW_PASSENGER_EMAIL
NEW_PASSENGER_OTP
RESET_OTP
DEPARTURE_AIRPORT_ID
ARRIVAL_AIRPORT_ID
AIRCRAFT_ID
SEAT_ID
SECOND_SEAT_ID
FLIGHT_ID
RESERVATION_ID
RESERVATION_CODE
TICKET_ID
SECOND_TICKET_ID
TICKET_NUMBER
NOTIFICATION_ID
```

Tekrar test yapiyorsan unique alanlari degistir:

```text
airportCode: M09, M10, M11...
registrationNumber: TC-MAN09, TC-MAN10...
flightNumber: MNL-0909-01, MNL-0909-02...
email: manual.passenger.0909@example.com, manual.passenger.0910@example.com...
```

## 1. Health ve Auth

### 1.1 Health

Endpoint:

```text
GET /health
```

Auth yok.

Beklenen response:

```json
{
  "success": true,
  "message": "Airline Automation API is running.",
  "data": {
    "uptime": 123
  }
}
```

### 1.2 Admin login

Endpoint:

```text
POST /api/auth/login
```

Request:

```json
{
  "email": "admin@airline.com",
  "password": "Admin123"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Giris basarili.",
  "data": {
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

Kaydet:

```text
ADMIN_ACCESS_TOKEN
ADMIN_REFRESH_TOKEN
```

Swagger `Authorize` alanina `ADMIN_ACCESS_TOKEN` gir.

### 1.3 Seed passenger login

Endpoint:

```text
POST /api/auth/login
```

Request:

```json
{
  "email": "passenger@airline.com",
  "password": "Passenger123"
}
```

Kaydet:

```text
PASSENGER_ACCESS_TOKEN
PASSENGER_REFRESH_TOKEN
```

### 1.4 Yeni passenger register

Endpoint:

```text
POST /api/auth/register
```

Request:

```json
{
  "firstName": "Manual",
  "lastName": "Passenger",
  "email": "manual.passenger.0909@example.com",
  "password": "Passenger123",
  "phoneNumber": "05555555555"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Kayit basarili. Email dogrulama mesaji gonderildi.",
  "data": {
    "email": "manual.passenger.0909@example.com",
    "emailVerified": false
  }
}
```

Beklenmeyen:

```text
accessToken veya refreshToken donmemeli.
passwordHash donmemeli.
```

Kaydet:

```text
NEW_PASSENGER_EMAIL
```

### 1.5 Dogrulanmamis kullanici login denemesi

Endpoint:

```text
POST /api/auth/login
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com",
  "password": "Passenger123"
}
```

Beklenen:

```text
403
Email adresi dogrulanmamis.
```

### 1.6 Verification OTP yeniden gonder

Endpoint:

```text
POST /api/auth/resend-verification-email
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Email dogrulama mesaji gonderildi.",
  "data": {
    "emailSent": true
  }
}
```

Inbox'tan 6 haneli OTP'yi al.

Kaydet:

```text
NEW_PASSENGER_OTP
```

### 1.7 Email dogrula

Endpoint:

```text
POST /api/auth/verify-email
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com",
  "otp": "123456"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Email adresi dogrulandi.",
  "data": {
    "email": "manual.passenger.0909@example.com",
    "emailVerified": true
  }
}
```

Ek beklenen:

```text
Hos geldiniz / email dogrulandi bilgi maili gelir.
```

### 1.8 Yeni passenger login

Endpoint:

```text
POST /api/auth/login
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com",
  "password": "Passenger123"
}
```

Beklenen:

```text
success true, accessToken ve refreshToken doner.
```

Istersen bundan sonra `PASSENGER_ACCESS_TOKEN` olarak yeni kullanicinin tokenini kullan.

### 1.9 Forgot password

Endpoint:

```text
POST /api/auth/forgot-password
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Sifre sifirlama mesaji gonderildi.",
  "data": {
    "emailSent": true
  }
}
```

Inbox'tan reset OTP'yi al.

Kaydet:

```text
RESET_OTP
```

### 1.10 Reset password

Endpoint:

```text
POST /api/auth/reset-password
```

Request:

```json
{
  "email": "manual.passenger.0909@example.com",
  "otp": "123456",
  "newPassword": "NewPass123"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Sifre guncellendi.",
  "data": {
    "passwordReset": true
  }
}
```

Ek beklenen:

```text
Sifre degistirildi bilgi maili gelir.
```

### 1.11 Eski ve yeni sifre login kontrolu

Eski sifre:

```json
{
  "email": "manual.passenger.0909@example.com",
  "password": "Passenger123"
}
```

Beklenen:

```text
401
```

Yeni sifre:

```json
{
  "email": "manual.passenger.0909@example.com",
  "password": "NewPass123"
}
```

Beklenen:

```text
success true
```

### 1.12 Refresh token

Swagger `Authorize` alaninda kullanicinin suresi gecmis access tokeni olmali.
Access token henuz suresi dolmadiysa endpoint `400` doner.

Endpoint:

```text
POST /api/auth/refresh-token
```

Request:

```json
{
  "refreshToken": "PASSENGER_REFRESH_TOKEN"
}
```

Beklenen:

```text
Yeni accessToken ve refreshToken doner.
Eski refreshToken revoke edilir.
Gonderilen expired accessToken blacklist'e alinir.
```

Ayni eski refreshToken ile tekrar refresh denersen beklenen:

```text
401 doner.
Guvenlik nedeniyle kullaniciya ait tum refresh tokenlar ve kayitli access tokenlar revoke edilir.
```

### 1.13 Logout

Endpoint:

```text
POST /api/auth/logout
```

Request:

```json
{
  "refreshToken": "PASSENGER_REFRESH_TOKEN"
}
```

Beklenen:

```json
{
  "success": true,
  "message": "Cikis basarili.",
  "data": {
    "loggedOut": true
  }
}
```

## 2. Role ve Admin Yetki Kontrolu

### 2.1 Passenger admin endpoint denemesi

Swagger `Authorize` alanina passenger token gir.

Endpoint:

```text
GET /api/users
```

Beklenen:

```text
403
Bu islem icin yetkiniz yok.
```

### 2.2 Admin user list

Swagger `Authorize` alanina admin token gir.

Endpoint:

```text
GET /api/users
```

Beklenen:

```text
success true, user listesi doner.
```

Test passenger id'sini kaydet.

### 2.3 Yeni admin olustur

Swagger `Authorize` alaninda admin token olmali.

Endpoint:

```text
POST /api/users/admins
```

Request:

```json
{
  "firstName": "Manual",
  "lastName": "Admin",
  "email": "manual.admin.0909@example.com",
  "password": "Admin123",
  "phoneNumber": "05555555555"
}
```

Beklenen:

```text
201
data.role ADMIN
data.emailVerified true
passwordHash donmez
```

Tekrar denersen email'i degistir.

### 2.4 Kullanici pasif yap

Endpoint:

```text
PATCH /api/users/{id}/status
```

Request:

```json
{
  "isActive": false
}
```

Beklenen:

```text
success true
data.isActive false
```

Pasif kullanici ile login dene:

```text
403
Kullanici pasif durumda.
```

Pasif kullanicinin eski access token'i ile auth isteyen bir endpoint dene:

```text
403
Kullanici pasif durumda.
```

Admin kendi `id` degeriyle kendini pasif yapmayi denerse beklenen:

```text
400
Kullanici kendi hesabini pasif edemez.
```

### 2.5 Kullanici aktif yap

Endpoint:

```text
PATCH /api/users/{id}/status
```

Request:

```json
{
  "isActive": true
}
```

Beklenen:

```text
data.isActive true
```

## 3. Admin Veri Hazirligi

Swagger `Authorize` alaninda admin token olmali.

### 3.1 Airport id'lerini al

Endpoint:

```text
GET /api/airports
```

Seed airport kodlari:

```text
IST
ESB
ADB
AYT
```

Kaydet:

```text
DEPARTURE_AIRPORT_ID
ARRIVAL_AIRPORT_ID
```

### 3.2 Airport create

Endpoint:

```text
POST /api/airports
```

Request:

```json
{
  "airportName": "Manual Test Airport",
  "airportCode": "M09",
  "city": "Manual City",
  "country": "Turkiye"
}
```

Beklenen:

```text
success true
```

Not:

```text
airportCode tam 3 karakter olmali ve unique olmali.
Tekrar testte M10, M11 gibi degistir.
```

### 3.3 Aircraft create

Endpoint:

```text
POST /api/aircrafts
```

Request:

```json
{
  "model": "Manual Test A320",
  "registrationNumber": "TC-MAN09",
  "seatCapacity": 8
}
```

Beklenen:

```text
success true
data.id doner
```

Kaydet:

```text
AIRCRAFT_ID
```

### 3.4 Aircraft seats

Endpoint:

```text
GET /api/seats/aircraft/{AIRCRAFT_ID}
```

Beklenen:

```text
8 adet seat doner.
```

Kaydet:

```text
SEAT_ID
SECOND_SEAT_ID
```

## 4. Flight Senaryolari

Swagger `Authorize` alaninda admin token olmali.

### 4.1 Hatali flight: ayni kalkis ve varis

Endpoint:

```text
POST /api/flights
```

Request:

```json
{
  "flightNumber": "MNL-BAD-0909",
  "departureAirportId": "DEPARTURE_AIRPORT_ID",
  "arrivalAirportId": "DEPARTURE_AIRPORT_ID",
  "aircraftId": "AIRCRAFT_ID",
  "departureTime": "2026-07-15T09:00:00.000Z",
  "arrivalTime": "2026-07-15T11:00:00.000Z",
  "basePrice": 2500,
  "gate": "M1"
}
```

Beklenen:

```text
400
Kalkis ve varis havaalani ayni olamaz.
```

### 4.2 Gecerli flight create

Endpoint:

```text
POST /api/flights
```

Request:

```json
{
  "flightNumber": "MNL-0909-01",
  "departureAirportId": "DEPARTURE_AIRPORT_ID",
  "arrivalAirportId": "ARRIVAL_AIRPORT_ID",
  "aircraftId": "AIRCRAFT_ID",
  "departureTime": "2026-07-15T09:00:00.000Z",
  "arrivalTime": "2026-07-15T11:00:00.000Z",
  "basePrice": 2500,
  "gate": "M1"
}
```

Degistir:

```text
departureAirportId = DEPARTURE_AIRPORT_ID
arrivalAirportId = ARRIVAL_AIRPORT_ID
aircraftId = AIRCRAFT_ID
```

Beklenen:

```text
success true
data.id doner
```

Kaydet:

```text
FLIGHT_ID
```

### 4.3 Flight search

Endpoint:

```text
POST /api/flights/search
```

Request:

```json
{
  "departureAirportId": "DEPARTURE_AIRPORT_ID",
  "arrivalAirportId": "ARRIVAL_AIRPORT_ID",
  "departureDate": "2026-07-15"
}
```

Beklenen:

```text
Olusturdugun flight listede gorunur.
```

### 4.4 Flight status

Endpoint:

```text
PATCH /api/flights/{FLIGHT_ID}/status
```

Request:

```json
{
  "status": "DELAYED"
}
```

Beklenen:

```text
data.status DELAYED
```

Sonra tekrar scheduled yap:

```json
{
  "status": "SCHEDULED"
}
```

## 5. Reservation ve Seat Lock

Swagger `Authorize` alaninda passenger token olmali.

### 5.1 Seat lock

Endpoint:

```text
POST /api/seats/lock
```

Request:

```json
{
  "flightId": "FLIGHT_ID",
  "seatId": "SEAT_ID"
}
```

Degistir:

```text
flightId = FLIGHT_ID
seatId = SEAT_ID
```

Beklenen:

```text
success true
```

### 5.2 Available seats

Endpoint:

```text
GET /api/seats/available/{FLIGHT_ID}
```

Beklenen:

```text
SEAT_ID status LOCKED gorunur.
```

### 5.3 Seat unlock

Endpoint:

```text
POST /api/seats/unlock
```

Request:

```json
{
  "flightId": "FLIGHT_ID",
  "seatId": "SEAT_ID"
}
```

Beklenen:

```text
success true
```

### 5.4 Reservation create

Endpoint:

```text
POST /api/reservations
```

Request:

```json
{
  "flightId": "FLIGHT_ID",
  "passengers": [
    {
      "firstName": "Manual",
      "lastName": "One",
      "gender": "MALE"
    },
    {
      "firstName": "Manual",
      "lastName": "Two",
      "gender": "FEMALE"
    }
  ]
}
```

Degistir:

```text
flightId = FLIGHT_ID
```

Beklenen:

```text
success true
data.id
data.reservationCode
data.status PENDING
```

Kaydet:

```text
RESERVATION_ID
RESERVATION_CODE
```

### 5.5 Reservation read

Endpointler:

```text
GET /api/reservations/my
GET /api/reservations/code/{RESERVATION_CODE}
GET /api/reservations/{RESERVATION_ID}
```

Beklenen:

```text
Owner passenger basarili gorur.
```

Admin token ile:

```text
GET /api/reservations
```

Beklenen:

```text
Tum reservations listelenir.
```

## 6. Payment

Swagger `Authorize` alaninda passenger token olmali.

### 6.1 Invalid kart validation

Endpoint:

```text
POST /api/payments/pay
```

Request:

```json
{
  "reservationId": "RESERVATION_ID",
  "paymentMethod": "CREDIT_CARD",
  "cardNumber": "1234 5678 9012 3456",
  "expiryDate": "12/2028",
  "cvv": "123",
  "cardHolderName": "Manual Passenger"
}
```

Degistir:

```text
reservationId = RESERVATION_ID
```

Beklenen:

```text
400
Validation hatasi.
Kart numarasi gecersiz.
```

### 6.2 Valid kart payment

Endpoint:

```text
POST /api/payments/pay
```

Request:

```json
{
  "reservationId": "RESERVATION_ID",
  "paymentMethod": "CREDIT_CARD",
  "cardNumber": "4242 4242 4242 4242",
  "expiryDate": "12/2028",
  "cvv": "123",
  "cardHolderName": "Manual Passenger"
}
```

Beklenen:

```text
success true
data.payment.status SUCCESSFUL
data.tickets iki adet
```

Kaydet:

```text
TICKET_ID
SECOND_TICKET_ID
TICKET_NUMBER
```

### 6.3 Ayni reservation tekrar odeme

Ayni body ile tekrar `POST /api/payments/pay`.

Beklenen:

```text
400
Odeme yalnizca PENDING rezervasyon icin yapilabilir.
```

Not:

```text
Odeme sonrasi reservation PAID oldugu icin duplicate kontrolunden once bu business kuralina takilir.
Yeni ticket olusmamali.
```

## 7. Ticket ve Check-in

Swagger `Authorize` alaninda passenger token olmali.

### 7.1 Ticket list

Endpoint:

```text
GET /api/tickets/my
```

Beklenen:

```text
Odeme sonrasi ticketlar gorunur.
```

### 7.2 Ticket detail

Endpoint:

```text
GET /api/tickets/{TICKET_NUMBER}
```

Beklenen:

```text
Owner passenger basarili gorur.
```

### 7.3 Check-in icin kisa vadeli flight hazirla

Check-in kurali:

```text
Ucus kalkisindan 24 saat once acilir, 1 saat kala kapanir.
```

Bu yuzden check-in testi icin kalkis zamani test anindan yaklasik 3 saat sonra olmali.
Admin token ile yeni flight olustur.

PowerShell/Node veya elle ISO uret:

```text
departureTime = simdiden 3 saat sonra ISO
arrivalTime = simdiden 5 saat sonra ISO
```

Request ornegi:

```json
{
  "flightNumber": "CHK-0909-01",
  "departureAirportId": "DEPARTURE_AIRPORT_ID",
  "arrivalAirportId": "ARRIVAL_AIRPORT_ID",
  "aircraftId": "AIRCRAFT_ID",
  "departureTime": "2026-06-09T15:00:00.000Z",
  "arrivalTime": "2026-06-09T17:00:00.000Z",
  "basePrice": 1800,
  "gate": "C1"
}
```

Degistir:

```text
departureAirportId = DEPARTURE_AIRPORT_ID
arrivalAirportId = ARRIVAL_AIRPORT_ID
aircraftId = AIRCRAFT_ID
flightNumber unique olsun
```

Sonra passenger token ile:

```text
Bu kisa vadeli flight icin yeni reservation olustur.
Valid kartla payment yap.
Yeni TICKET_ID ve SECOND_TICKET_ID kaydet.
```

### 7.4 Check-in basarili

Endpoint:

```text
POST /api/checkins
```

Request:

```json
{
  "ticketId": "TICKET_ID",
  "seatId": "SEAT_ID"
}
```

Degistir:

```text
ticketId = TICKET_ID
seatId = SEAT_ID
```

Beklenen:

```text
success true
boardingPassNumber doner
```

### 7.5 Ayni ticket tekrar check-in

Ayni body ile tekrar `POST /api/checkins`.

Beklenen:

```text
409
Bu bilet icin check-in zaten yapilmis.
```

### 7.6 Ayni flight ayni seat ikinci ticket

Endpoint:

```text
POST /api/checkins
```

Request:

```json
{
  "ticketId": "SECOND_TICKET_ID",
  "seatId": "SEAT_ID"
}
```

Degistir:

```text
ticketId = SECOND_TICKET_ID
seatId = SEAT_ID
```

Beklenen:

```text
409
Ayni ucusta ayni koltuk ikinci kez kullanilamaz.
```

### 7.7 Boarding pass

Endpoint:

```text
GET /api/checkins/boarding-pass/{TICKET_ID}
```

Beklenen:

```text
Owner veya admin basarili gorur.
```

### 7.8 Check-in iptal

Endpoint:

```text
DELETE /api/checkins/{TICKET_ID}
```

Beklenen:

```text
success true
```

## 8. Notifications

Swagger `Authorize` alaninda passenger token olmali.

### 8.1 My notifications

Endpoint:

```text
GET /api/notifications/my
```

Beklenen:

```text
Reservation, payment, ticket ve check-in notificationlari gorunur.
```

Kaydet:

```text
NOTIFICATION_ID
```

### 8.2 Mark read

Endpoint:

```text
PATCH /api/notifications/{NOTIFICATION_ID}/read
```

Beklenen:

```text
data.isRead true
```

## 9. Admin Refund, Reports, Audit

Swagger `Authorize` alaninda admin token olmali.

### 9.1 Refund

Endpoint:

```text
POST /api/payments/refund/{RESERVATION_ID}
```

Beklenen:

```text
reservation CANCELLED
payment REFUNDED
ticketlar REFUNDED
audit log olusur
```

### 9.2 Payment list

Endpoint:

```text
GET /api/payments
```

Beklenen:

```text
SUCCESSFUL ve REFUNDED payment kayitlari gorunur.
```

### 9.3 Reports

Endpointler:

```text
GET /api/reports/dashboard
GET /api/reports/sales
GET /api/reports/flight-occupancy
```

Beklenen:

```text
success true
money alanlari number olarak doner.
```

### 9.4 Audit logs

Endpoint:

```text
GET /api/audit-logs
```

Beklenen action ornekleri:

```text
PAYMENT_REFUNDED
FLIGHT_CREATED
FLIGHT_STATUS_UPDATED
USER_STATUS_UPDATED
```

## 10. Worker Expire Senaryosu

Bu senaryo Swagger ile reservation olusturur, sonucu worker uretir.

Worker ac:

```bash
npm run worker
```

Passenger token ile yeni reservation olustur ve odeme yapma.

Kaydet:

```text
RESERVATION_ID
```

Yaklasik 30 dakika bekle.

Endpoint:

```text
GET /api/reservations/{RESERVATION_ID}
```

Beklenen:

```text
data.status EXPIRED
```

Endpoint:

```text
GET /api/notifications/my
```

Beklenen:

```text
RESERVATION_EXPIRED notification gorunur.
```

## Final Kabul Kriterleri

Manuel Swagger testi basarili sayilmasi icin:

```text
Admin/passenger token akisi calisir.
Email verification ve password reset OTP akisi calisir.
Passenger admin endpointlerinde 403 alir.
Admin airport/aircraft/flight olusturabilir.
Ayni kalkis/varis airport hatasi alinir.
Reservation olusturulur.
Invalid kart validation'da kalir.
Valid kart payment ve ticket uretir.
Check-in zaman ve seat kurallari calisir.
Refund audit log uretir.
Reports ve DTO response'lari temiz doner.
Worker reservation expire notification uretir.
```
