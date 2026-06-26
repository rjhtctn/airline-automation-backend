const logger = require("../config/logger");
const flightRepository = require("../repositories/flight.repository");
const reservationRepository = require("../repositories/reservation.repository");
const { reservationQueue } = require("../jobs/queues");
const { addMinutes } = require("../utils/dateUtils");
const generateCode = require("../utils/generateCode");
const ApiError = require("../utils/ApiError");

const create = async ({ userId, flightId, seatClass, passengers }) => {
  const flight = await flightRepository.findById(flightId);
  if (!flight) throw new ApiError(404, "Ucus bulunamadi.");
  if (!["SCHEDULED", "DELAYED"].includes(flight.status))
    throw new ApiError(400, "Bu ucusa rezervasyon yapilamaz.");

  if (flight.departureTime < new Date()) {
    throw new ApiError(400, "Kalkmis ucusa rezervasyon yapilamaz.");
  }

  const existing = await reservationRepository.findActiveByUserAndFlight(userId, flightId);
  if (existing) {
    throw new ApiError(409, "Bu ucus icin zaten aktif bir rezervasyonunuz bulunuyor.");
  }

  const reservation = await reservationRepository.createWithPassengers({
    reservationCode: generateCode("RSV"),
    userId,
    flightId,
    seatClass,
    expireDate: addMinutes(new Date(), 30),
    passengers,
  }, flight.aircraft.seatCapacity);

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
  if (reservation.status !== "PENDING")
    throw new ApiError(400, "Sadece bekleyen rezervasyonlar iptal edilebilir. Odenmis rezervasyonlar icin bilet iptali yapin.");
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
