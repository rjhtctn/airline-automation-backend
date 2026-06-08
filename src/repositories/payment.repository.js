const prisma = require("../config/prisma");

const includeRelations = {
  reservation: {
    include: {
      passengers: true,
      flight: true,
      user: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
  },
};

const findSuccessfulByReservation = (reservationId) =>
  prisma.payment.findFirst({
    where: { reservationId, status: "SUCCESSFUL" },
  });

const findAll = () =>
  prisma.payment.findMany({
    include: includeRelations,
    orderBy: { paymentDate: "desc" },
  });

const refundByReservation = (reservationId) =>
  prisma.payment.updateMany({
    where: { reservationId, status: "SUCCESSFUL" },
    data: { status: "REFUNDED" },
  });

module.exports = {
  findSuccessfulByReservation,
  findAll,
  refundByReservation,
};
