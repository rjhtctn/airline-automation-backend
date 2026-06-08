const prisma = require("../config/prisma");

const findMany = () =>
  prisma.aircraft.findMany({
    where: { isActive: true },
    include: { seats: true },
  });

const findById = (id) =>
  prisma.aircraft.findUnique({
    where: { id },
    include: { seats: true },
  });

const findByRegistration = (registrationNumber) =>
  prisma.aircraft.findUnique({ where: { registrationNumber } });

const createWithSeats = (data, seats) =>
  prisma.aircraft.create({
    data: {
      model: data.model,
      registrationNumber: data.registrationNumber,
      seatCapacity: data.seatCapacity,
      seats: { createMany: { data: seats } },
    },
    include: { seats: true },
  });

const update = (id, data) =>
  prisma.aircraft.update({
    where: { id },
    data,
    include: { seats: true },
  });

const addSeats = (aircraftId, seats) =>
  prisma.seat.createMany({
    data: seats.map((seat) => ({ ...seat, aircraftId })),
    skipDuplicates: true,
  });

const softDelete = (id) =>
  prisma.aircraft.update({
    where: { id },
    data: { isActive: false },
  });

const hasActiveFlights = (id) =>
  prisma.flight.count({
    where: {
      aircraftId: id,
      status: { in: ["SCHEDULED", "DELAYED"] },
    },
  });

module.exports = {
  findMany,
  findById,
  findByRegistration,
  createWithSeats,
  update,
  addSeats,
  softDelete,
  hasActiveFlights,
};
