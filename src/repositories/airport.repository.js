const prisma = require("../config/prisma");

const findMany = () =>
  prisma.airport.findMany({
    where: { isActive: true },
    orderBy: { airportCode: "asc" },
  });

const findById = (id) => prisma.airport.findUnique({ where: { id } });

const findByCode = (airportCode) =>
  prisma.airport.findUnique({ where: { airportCode } });

const create = (data) => prisma.airport.create({ data });

const update = (id, data) => prisma.airport.update({ where: { id }, data });

const softDelete = (id) =>
  prisma.airport.update({
    where: { id },
    data: { isActive: false },
  });

const hasActiveFlights = (id) =>
  prisma.flight.count({
    where: {
      OR: [{ departureAirportId: id }, { arrivalAirportId: id }],
      status: { in: ["SCHEDULED", "DELAYED"] },
    },
  });

module.exports = {
  findMany,
  findById,
  findByCode,
  create,
  update,
  softDelete,
  hasActiveFlights,
};
