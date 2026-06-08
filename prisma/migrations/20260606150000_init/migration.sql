CREATE TABLE `User` (
  `id` VARCHAR(191) NOT NULL,
  `firstName` VARCHAR(191) NOT NULL,
  `lastName` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `passwordHash` VARCHAR(191) NOT NULL,
  `phoneNumber` VARCHAR(191) NULL,
  `role` ENUM('PASSENGER', 'ADMIN') NOT NULL DEFAULT 'PASSENGER',
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PassengerProfile` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `nationalId` VARCHAR(191) NULL,
  `passportNumber` VARCHAR(191) NULL,
  `dateOfBirth` DATETIME(3) NULL,
  `gender` ENUM('MALE', 'FEMALE', 'OTHER') NULL,
  `nationality` VARCHAR(191) NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Airport` (
  `id` VARCHAR(191) NOT NULL,
  `airportName` VARCHAR(191) NOT NULL,
  `airportCode` VARCHAR(191) NOT NULL,
  `city` VARCHAR(191) NOT NULL,
  `country` VARCHAR(191) NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Aircraft` (
  `id` VARCHAR(191) NOT NULL,
  `model` VARCHAR(191) NOT NULL,
  `registrationNumber` VARCHAR(191) NOT NULL,
  `seatCapacity` INTEGER NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Seat` (
  `id` VARCHAR(191) NOT NULL,
  `aircraftId` VARCHAR(191) NOT NULL,
  `seatNumber` VARCHAR(191) NOT NULL,
  `seatClass` ENUM('ECONOMY', 'BUSINESS', 'FIRST_CLASS') NOT NULL DEFAULT 'ECONOMY',
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Flight` (
  `id` VARCHAR(191) NOT NULL,
  `flightNumber` VARCHAR(191) NOT NULL,
  `departureAirportId` VARCHAR(191) NOT NULL,
  `arrivalAirportId` VARCHAR(191) NOT NULL,
  `aircraftId` VARCHAR(191) NOT NULL,
  `departureTime` DATETIME(3) NOT NULL,
  `arrivalTime` DATETIME(3) NOT NULL,
  `basePrice` DECIMAL(10, 2) NOT NULL,
  `gate` VARCHAR(191) NULL,
  `status` ENUM('SCHEDULED', 'DELAYED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'SCHEDULED',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Reservation` (
  `id` VARCHAR(191) NOT NULL,
  `reservationCode` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `flightId` VARCHAR(191) NOT NULL,
  `reservationDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expireDate` DATETIME(3) NOT NULL,
  `status` ENUM('PENDING', 'PAID', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ReservationPassenger` (
  `id` VARCHAR(191) NOT NULL,
  `reservationId` VARCHAR(191) NOT NULL,
  `firstName` VARCHAR(191) NOT NULL,
  `lastName` VARCHAR(191) NOT NULL,
  `nationalId` VARCHAR(191) NULL,
  `passportNumber` VARCHAR(191) NULL,
  `dateOfBirth` DATETIME(3) NULL,
  `gender` ENUM('MALE', 'FEMALE', 'OTHER') NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Ticket` (
  `id` VARCHAR(191) NOT NULL,
  `ticketNumber` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `flightId` VARCHAR(191) NOT NULL,
  `reservationId` VARCHAR(191) NOT NULL,
  `seatId` VARCHAR(191) NULL,
  `passengerFirstName` VARCHAR(191) NOT NULL,
  `passengerLastName` VARCHAR(191) NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('ACTIVE', 'CANCELLED', 'USED', 'REFUNDED') NOT NULL DEFAULT 'ACTIVE',
  `isCheckedIn` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Payment` (
  `id` VARCHAR(191) NOT NULL,
  `reservationId` VARCHAR(191) NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `paymentMethod` ENUM('CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER') NOT NULL,
  `status` ENUM('PENDING', 'SUCCESSFUL', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `transactionNumber` VARCHAR(191) NOT NULL,
  `paymentDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CheckIn` (
  `id` VARCHAR(191) NOT NULL,
  `ticketId` VARCHAR(191) NOT NULL,
  `flightId` VARCHAR(191) NOT NULL,
  `seatId` VARCHAR(191) NOT NULL,
  `checkInDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `boardingPassNumber` VARCHAR(191) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Notification` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `message` VARCHAR(191) NOT NULL,
  `type` ENUM('RESERVATION_CREATED', 'PAYMENT_SUCCESSFUL', 'FLIGHT_DELAYED', 'FLIGHT_CANCELLED', 'CHECKIN_COMPLETED', 'TICKET_CANCELLED') NOT NULL,
  `isRead` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AuditLog` (
  `id` VARCHAR(191) NOT NULL,
  `adminId` VARCHAR(191) NOT NULL,
  `action` VARCHAR(191) NOT NULL,
  `entityName` VARCHAR(191) NOT NULL,
  `entityId` VARCHAR(191) NULL,
  `oldValue` JSON NULL,
  `newValue` JSON NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE UNIQUE INDEX `User_email_key` ON `User`(`email`);
CREATE UNIQUE INDEX `PassengerProfile_userId_key` ON `PassengerProfile`(`userId`);
CREATE UNIQUE INDEX `Airport_airportCode_key` ON `Airport`(`airportCode`);
CREATE UNIQUE INDEX `Aircraft_registrationNumber_key` ON `Aircraft`(`registrationNumber`);
CREATE UNIQUE INDEX `Seat_aircraftId_seatNumber_key` ON `Seat`(`aircraftId`, `seatNumber`);
CREATE UNIQUE INDEX `Flight_flightNumber_key` ON `Flight`(`flightNumber`);
CREATE UNIQUE INDEX `Reservation_reservationCode_key` ON `Reservation`(`reservationCode`);
CREATE UNIQUE INDEX `Ticket_ticketNumber_key` ON `Ticket`(`ticketNumber`);
CREATE UNIQUE INDEX `Payment_transactionNumber_key` ON `Payment`(`transactionNumber`);
CREATE UNIQUE INDEX `CheckIn_ticketId_key` ON `CheckIn`(`ticketId`);
CREATE UNIQUE INDEX `CheckIn_boardingPassNumber_key` ON `CheckIn`(`boardingPassNumber`);
CREATE UNIQUE INDEX `CheckIn_flightId_seatId_key` ON `CheckIn`(`flightId`, `seatId`);

ALTER TABLE `PassengerProfile` ADD CONSTRAINT `PassengerProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Seat` ADD CONSTRAINT `Seat_aircraftId_fkey` FOREIGN KEY (`aircraftId`) REFERENCES `Aircraft`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Flight` ADD CONSTRAINT `Flight_departureAirportId_fkey` FOREIGN KEY (`departureAirportId`) REFERENCES `Airport`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Flight` ADD CONSTRAINT `Flight_arrivalAirportId_fkey` FOREIGN KEY (`arrivalAirportId`) REFERENCES `Airport`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Flight` ADD CONSTRAINT `Flight_aircraftId_fkey` FOREIGN KEY (`aircraftId`) REFERENCES `Aircraft`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Reservation` ADD CONSTRAINT `Reservation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Reservation` ADD CONSTRAINT `Reservation_flightId_fkey` FOREIGN KEY (`flightId`) REFERENCES `Flight`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `ReservationPassenger` ADD CONSTRAINT `ReservationPassenger_reservationId_fkey` FOREIGN KEY (`reservationId`) REFERENCES `Reservation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_flightId_fkey` FOREIGN KEY (`flightId`) REFERENCES `Flight`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_reservationId_fkey` FOREIGN KEY (`reservationId`) REFERENCES `Reservation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_seatId_fkey` FOREIGN KEY (`seatId`) REFERENCES `Seat`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_reservationId_fkey` FOREIGN KEY (`reservationId`) REFERENCES `Reservation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CheckIn` ADD CONSTRAINT `CheckIn_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `Ticket`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CheckIn` ADD CONSTRAINT `CheckIn_flightId_fkey` FOREIGN KEY (`flightId`) REFERENCES `Flight`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CheckIn` ADD CONSTRAINT `CheckIn_seatId_fkey` FOREIGN KEY (`seatId`) REFERENCES `Seat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
