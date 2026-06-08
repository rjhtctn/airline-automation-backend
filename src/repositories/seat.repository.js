const prisma = require("../config/prisma");

const findById = (id) =>
  prisma.seat.findUnique({
    where: { id },
    include: { aircraft: true },
  });

const findByAircraftId = (aircraftId) =>
  prisma.seat.findMany({
    where: { aircraftId, isActive: true },
    orderBy: { seatNumber: "asc" },
  });

const findOccupiedByFlightId = (flightId) =>
  prisma.checkIn.findMany({
    where: { flightId },
    select: { seatId: true },
  });

const findFlightWithSeats = (flightId) =>
  prisma.flight.findUnique({
    where: { id: flightId },
    include: {
      aircraft: {
        include: {
          seats: {
            where: { isActive: true },
            orderBy: { seatNumber: "asc" },
          },
        },
      },
    },
  });

module.exports = {
  findById,
  findByAircraftId,
  findOccupiedByFlightId,
  findFlightWithSeats,
};
