const prisma = require("../config/prisma");
const logger = require("../config/logger");

const processReservationExpire = async (job) => {
  const { reservationId } = job.data;
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
  });
  if (!reservation) {
    logger.warn(`Reservation ${reservationId} not found for expiration job`);
    return { expired: false, reason: "not_found" };
  }

  if (reservation.status !== "PENDING") {
    return { expired: false, reason: "status_changed" };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const expiredReservation = await tx.reservation.update({
      where: { id: reservation.id },
      data: { status: "EXPIRED" },
    });

    await tx.notification.create({
      data: {
        userId: reservation.userId,
        title: "Rezervasyon suresi doldu",
        message: `${reservation.reservationCode} kodlu rezervasyonunuzun odeme suresi doldu.`,
        type: "RESERVATION_EXPIRED",
      },
    });

    return expiredReservation;
  });

  return { expired: true, reservationId: updated.id };
};

module.exports = processReservationExpire;
