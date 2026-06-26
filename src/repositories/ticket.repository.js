const prisma = require("../config/prisma");

const includeRelations = {
  flight: {
    include: { departureAirport: true, arrivalAirport: true, aircraft: true },
  },
  reservation: true,
  seat: true,
  checkIn: true,
  user: true,
};

const findMine = (userId) =>
  prisma.ticket.findMany({
    where: { userId },
    include: includeRelations,
    orderBy: { createdAt: "desc" },
  });

const findAll = () =>
  prisma.ticket.findMany({
    include: includeRelations,
    orderBy: { createdAt: "desc" },
  });

const findByTicketNumber = (ticketNumber) =>
  prisma.ticket.findUnique({
    where: { ticketNumber },
    include: includeRelations,
  });

const findById = (id) =>
  prisma.ticket.findUnique({
    where: { id },
    include: includeRelations,
  });

const update = (id, data) =>
  prisma.ticket.update({
    where: { id },
    data,
    include: includeRelations,
  });

module.exports = {
  findMine,
  findAll,
  findByTicketNumber,
  findById,
  update,
};
