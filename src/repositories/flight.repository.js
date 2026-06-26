const prisma = require("../config/prisma");

const includeRelations = {
  departureAirport: true,
  arrivalAirport: true,
  aircraft: true,
  _count: {
    select: {
      tickets: {
        where: {
          status: { in: ["ACTIVE", "USED"] },
        },
      },
    },
  },
};

const findMany = () =>
  prisma.flight.findMany({
    include: includeRelations,
    orderBy: { departureTime: "asc" },
  });

const search = ({ departureAirportId, arrivalAirportId, departureDate }) => {
  const where = {
    status: { in: ["SCHEDULED", "DELAYED"] },
  };

  if (departureAirportId) where.departureAirportId = departureAirportId;
  if (arrivalAirportId) where.arrivalAirportId = arrivalAirportId;
  if (departureDate) {
    const start = new Date(departureDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    
    const now = new Date();
    where.departureTime = { gte: start > now ? start : now, lt: end };
  } else {
    where.departureTime = { gte: new Date() };
  }

  return prisma.flight.findMany({
    where,
    include: includeRelations,
    orderBy: { departureTime: "asc" },
  });
};

const findById = (id) =>
  prisma.flight.findUnique({
    where: { id },
    include: includeRelations,
  });

const findByNumber = (flightNumber) =>
  prisma.flight.findUnique({ where: { flightNumber } });

const create = (data) =>
  prisma.flight.create({ data, include: includeRelations });

const update = (id, data) =>
  prisma.flight.update({
    where: { id },
    data,
    include: includeRelations,
  });

const updateStatus = (id, status) =>
  prisma.flight.update({
    where: { id },
    data: { status },
    include: includeRelations,
  });

const remove = (id) => prisma.flight.delete({ where: { id } });

const findAircraftOverlap = ({
  aircraftId,
  departureTime,
  arrivalTime,
  excludeFlightId,
}) => {
  const where = {
    aircraftId,
    status: { notIn: ["CANCELLED", "COMPLETED"] },
    departureTime: { lt: arrivalTime },
    arrivalTime: { gt: departureTime },
  };
  if (excludeFlightId) {
    where.id = { not: excludeFlightId };
  }
  return prisma.flight.findFirst({ where });
};

const findPassengersForNotification = (flightId) =>
  prisma.reservation.findMany({
    where: { flightId, status: { in: ["PENDING", "PAID"] } },
    select: { userId: true },
  });

module.exports = {
  findMany,
  search,
  findById,
  findByNumber,
  create,
  update,
  updateStatus,
  remove,
  findAircraftOverlap,
  findPassengersForNotification,
};
