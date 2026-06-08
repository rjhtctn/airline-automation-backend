const logger = require("../config/logger");
const flightRepository = require("../repositories/flight.repository");
const reservationRepository = require("../repositories/reservation.repository");
const { reservationQueue } = require("../jobs/queues");
const { addMinutes } = require("../utils/dateUtils");
const generateCode = require("../utils/generateCode");
const ApiError = require("../utils/ApiError");

const create = async ({ userId, flightId, passengers }) => {
  const flight = await flightRepository.findById(flightId);
  if (!flight) throw new ApiError(404, "Ucus bulunamadi.");
  if (!["SCHEDULED", "DELAYED"].includes(flight.status))
    throw new ApiError(400, "Bu ucusa rezervasyon yapilamaz.");

  const reservedSeats =
    await reservationRepository.countActiveSeatsForFlight(flightId);
  if (reservedSeats + passengers.length > flight.aircraft.seatCapacity) {
    throw new ApiError(400, "Yolcu sayisi bos koltuk sayisindan fazla olamaz.");
  }

  const reservation = await reservationRepository.createWithPassengers({
    reservationCode: generateCode("RSV"),
    userId,
    flightId,
    expireDate: addMinutes(new Date(), 30),
    passengers,
  });

  try {
    await reservationQueue.add(
      "expire-reservation",
      { reservationId: reservation.id },
      { delay: 30 * 60 * 1000 },
    );
  } catch (error) {
    logger.warn(`Reservation expire job could not be queued: ${error.message}`);
  }

  return reservation;
};

const findMine = (userId) => reservationRepository.findMine(userId);

const findAll = () => reservationRepository.findAll();

const findById = async ({ id, user }) => {
  const reservation = await reservationRepository.findById(id);
  if (!reservation) throw new ApiError(404, "Rezervasyon bulunamadi.");
  if (user.role !== "ADMIN" && reservation.userId !== user.id)
    throw new ApiError(403, "Bu rezervasyonu goruntuleyemezsiniz.");
  return reservation;
};

const findByCode = async ({ reservationCode, user }) => {
  const reservation = await reservationRepository.findByCode(reservationCode);
  if (!reservation) throw new ApiError(404, "Rezervasyon bulunamadi.");
  if (user.role !== "ADMIN" && reservation.userId !== user.id)
    throw new ApiError(403, "Bu rezervasyonu goruntuleyemezsiniz.");
  return reservation;
};

const cancel = async ({ id, user }) => {
  const reservation = await findById({ id, user });
  if (!["PENDING", "PAID"].includes(reservation.status))
    throw new ApiError(400, "Bu rezervasyon iptal edilemez.");
  return reservationRepository.updateStatus(id, "CANCELLED");
};

module.exports = {
  create,
  findMine,
  findAll,
  findById,
  findByCode,
  cancel,
};
