const prisma = require("../config/prisma");

const includeRelations = {
  ticket: true,
  flight: {
    include: {
      departureAirport: true,
      arrivalAirport: true,
      aircraft: true,
    },
  },
  seat: true,
};

const create = (data) =>
  prisma.$transaction(async (tx) => {
    const checkIn = await tx.checkIn.create({
      data,
      include: includeRelations,
    });
    await tx.ticket.update({
      where: { id: data.ticketId },
      data: { isCheckedIn: true, seatId: data.seatId },
    });
    return checkIn;
  });

const findByTicketId = (ticketId) =>
  prisma.checkIn.findUnique({
    where: { ticketId },
    include: includeRelations,
  });

const findByFlightSeat = (flightId, seatId) =>
  prisma.checkIn.findUnique({
    where: {
      flightId_seatId: { flightId, seatId },
    },
    include: includeRelations,
  });

const removeByTicketId = (ticketId) =>
  prisma.$transaction(async (tx) => {
    const deleted = await tx.checkIn.delete({
      where: { ticketId },
    });
    await tx.ticket.update({
      where: { id: ticketId },
      data: { isCheckedIn: false, seatId: null },
    });
    return deleted;
  });

module.exports = {
  create,
  findByTicketId,
  findByFlightSeat,
  removeByTicketId,
};
