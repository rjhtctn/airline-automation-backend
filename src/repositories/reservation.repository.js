const prisma = require("../config/prisma");

const includeRelations = {
  user: { select: { id: true, firstName: true, lastName: true, email: true } },
  flight: {
    include: { departureAirport: true, arrivalAirport: true, aircraft: true },
  },
  passengers: true,
  tickets: true,
  payments: true,
};

const createWithPassengers = (data, seatCapacity) =>
  prisma.$transaction(async (tx) => {
    // Atomic kapasite kontrolü
    const reservedSeats = await tx.reservationPassenger.count({
      where: {
        reservation: {
          flightId: data.flightId,
          status: { in: ["PENDING", "PAID"] },
        },
      },
    });

    if (reservedSeats + data.passengers.length > seatCapacity) {
      const error = new Error("Yolcu sayisi bos koltuk sayisindan fazla olamaz.");
      error.isOperational = true;
      error.statusCode = 400;
      throw error;
    }

    const reservation = await tx.reservation.create({
      data: {
        reservationCode: data.reservationCode,
        userId: data.userId,
        flightId: data.flightId,
        seatClass: data.seatClass || "ECONOMY",
        expireDate: data.expireDate,
        passengers: { createMany: { data: data.passengers } },
      },
      include: includeRelations,
    });

    await tx.notification.create({
      data: {
        userId: data.userId,
        title: "Rezervasyon olusturuldu",
        message: `${reservation.reservationCode} kodlu rezervasyonunuz olusturuldu.`,
        type: "RESERVATION_CREATED",
      },
    });

    return reservation;
  }, { isolationLevel: 'Serializable' });

const findById = (id) =>
  prisma.reservation.findUnique({
    where: { id },
    include: includeRelations,
  });

const findByCode = (reservationCode) =>
  prisma.reservation.findUnique({
    where: { reservationCode },
    include: includeRelations,
  });

const findMine = (userId) =>
  prisma.reservation.findMany({
    where: { userId },
    include: includeRelations,
    orderBy: { createdAt: "desc" },
  });

const findAll = () =>
  prisma.reservation.findMany({
    include: includeRelations,
    orderBy: { createdAt: "desc" },
  });

const updateStatus = (id, status) =>
  prisma.reservation.update({
    where: { id },
    data: { status },
    include: includeRelations,
  });

const findActiveByUserAndFlight = (userId, flightId) =>
  prisma.reservation.findFirst({
    where: {
      userId,
      flightId,
      status: { in: ["PENDING", "PAID"] },
    },
  });

const countActiveSeatsForFlight = (flightId) =>
  prisma.reservationPassenger.count({
    where: {
      reservation: {
        flightId,
        status: { in: ["PENDING", "PAID"] },
      },
    },
  });

module.exports = {
  createWithPassengers,
  findById,
  findByCode,
  findMine,
  findAll,
  updateStatus,
  countActiveSeatsForFlight,
  findActiveByUserAndFlight,
};
