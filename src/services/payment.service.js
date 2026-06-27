const crypto = require("crypto");
const prisma = require("../config/prisma");
const paymentRepository = require("../repositories/payment.repository");
const reservationRepository = require("../repositories/reservation.repository");
const auditLogService = require("./auditLog.service");
const generateTicketNumber = require("../utils/generateTicketNumber");
const ApiError = require("../utils/ApiError");

console.log("=== PRISMA CLIENT PATH ===", require.resolve("@prisma/client"));
console.log("=== PRISMA CLIENT KEYS ===", Object.keys(prisma));

const transactionNumber = () =>
  `TXN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

const pay = async ({ userId, reservationId, paymentMethod }) => {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation) throw new ApiError(404, "Rezervasyon bulunamadi.");
  if (reservation.userId !== userId)
    throw new ApiError(403, "Bu rezervasyon icin odeme yapamazsiniz.");
  if (reservation.status !== "PENDING")
    throw new ApiError(
      400,
      "Odeme yalnizca PENDING rezervasyon icin yapilabilir.",
    );
  if (reservation.expireDate < new Date())
    throw new ApiError(400, "Rezervasyon suresi dolmus.");

  const existingPayment =
    await paymentRepository.findSuccessfulByReservation(reservationId);
  if (existingPayment) throw new ApiError(409, "Bu rezervasyon zaten odenmis.");

<<<<<<< HEAD
  const multiplier =
    reservation.seatClass === "FIRST_CLASS"
      ? 4
      : reservation.seatClass === "BUSINESS"
      ? 2.5
      : 1;
  const unitPrice = Number(reservation.flight.basePrice) * multiplier;
  const amount = unitPrice * reservation.passengers.length;
=======
  const basePrice = Number(reservation.flight.basePrice);
  const amount = basePrice * reservation.passengers.length;
>>>>>>> 8b97e9d (refactor: update database schema, repository layers, and business logic for airline automation)

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        reservationId,
        amount,
        paymentMethod,
        status: "SUCCESSFUL",
        transactionNumber: transactionNumber(),
      },
    });

    await tx.reservation.update({
      where: { id: reservationId },
      data: { status: "PAID" },
    });

    const tickets = [];
    for (const passenger of reservation.passengers) {
      const ticket = await tx.ticket.create({
        data: {
          ticketNumber: generateTicketNumber(),
          userId,
          flightId: reservation.flightId,
          reservationId: reservation.id,
          passengerFirstName: passenger.firstName,
          passengerLastName: passenger.lastName,
<<<<<<< HEAD
          price: unitPrice,
          seatClass: reservation.seatClass,
=======
          price: basePrice,
>>>>>>> 8b97e9d (refactor: update database schema, repository layers, and business logic for airline automation)
        },
      });
      tickets.push(ticket);
    }

    await tx.notification.create({
      data: {
        userId,
        title: "Odeme basarili",
        message: `${reservation.reservationCode} kodlu rezervasyonunuz odendi ve biletleriniz olusturuldu.`,
        type: "PAYMENT_SUCCESSFUL",
      },
    });

    await tx.notification.createMany({
      data: tickets.map((ticket) => ({
        userId,
        title: "Bilet olusturuldu",
        message: `${ticket.ticketNumber} numarali biletiniz olusturuldu.`,
        type: "TICKET_CREATED",
      })),
    });

    return { payment, tickets };
  });
};

const findAll = () => paymentRepository.findAll();

const refund = async ({ reservationId, adminId }) => {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation) throw new ApiError(404, "Rezervasyon bulunamadi.");
  const successful =
    await paymentRepository.findSuccessfulByReservation(reservationId);
  if (!successful) throw new ApiError(404, "Basarili odeme bulunamadi.");

  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { reservationId, status: "SUCCESSFUL" },
      data: { status: "REFUNDED" },
    });
    await tx.ticket.updateMany({
      where: { reservationId, status: "ACTIVE" },
      data: { status: "REFUNDED" },
    });
    await tx.reservation.update({
      where: { id: reservationId },
      data: { status: "CANCELLED" },
    });
  });

  await auditLogService.logAdminAction({
    adminId,
    action: "PAYMENT_REFUNDED",
    entityName: "Reservation",
    entityId: reservation.id,
    oldValue: successful,
    newValue: { status: "REFUNDED" },
  });
  return reservationRepository.findById(reservationId);
};

module.exports = {
  pay,
  findAll,
  refund,
};
