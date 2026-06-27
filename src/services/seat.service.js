const redis = require("../config/redis");
const redisKeys = require("../constants/redisKeys");
const statuses = require("../constants/statuses");
const seatRepository = require("../repositories/seat.repository");
const ApiError = require("../utils/ApiError");

const LOCK_TTL_SECONDS = 15 * 60;

const listByAircraft = (aircraftId) =>
  seatRepository.findByAircraftId(aircraftId);

const getLockedSeatIds = async (flightId) => {
  const keys = [];
  let cursor = "0";
  do {
    const [nextCursor, batch] = await redis.scan(
      cursor,
      "MATCH",
      redisKeys.seatLockPattern(flightId),
      "COUNT",
      100,
    );
    cursor = nextCursor;
    keys.push(...batch);
  } while (cursor !== "0");
  return keys.map((key) => key.split(":").pop());
};

const getAvailableByFlight = async (flightId) => {
  const flight = await seatRepository.findFlightWithSeats(flightId);
  if (!flight) throw new ApiError(404, "Ucus bulunamadi.");

  const occupied = await seatRepository.findOccupiedByFlightId(flightId);
  const occupiedSet = new Set(occupied.map((item) => item.seatId));
  const lockedSet = new Set(await getLockedSeatIds(flightId));

  return flight.aircraft.seats.map((seat) => {
    let status = statuses.seat.AVAILABLE;
    if (occupiedSet.has(seat.id)) status = statuses.seat.OCCUPIED;
    else if (lockedSet.has(seat.id)) status = statuses.seat.LOCKED;
    return { ...seat, status };
  });
};

const lock = async ({ flightId, seatId, userId, ticketSeatClass }) => {
  const flight = await seatRepository.findFlightWithSeats(flightId);
  if (!flight) throw new ApiError(404, "Ucus bulunamadi.");
  const seat = await seatRepository.findById(seatId);
  if (!seat || seat.aircraftId !== flight.aircraftId)
    throw new ApiError(400, "Koltuk bu ucusun ucagina ait degil.");

  if (ticketSeatClass && seat.seatClass !== ticketSeatClass)
    throw new ApiError(
      400,
      `Biletiniz ${ticketSeatClass} sinifinda. Lutfen bu sinifa ait bir koltuk secin.`,
    );

  const occupied = await seatRepository.findOccupiedByFlightId(flightId);
  if (occupied.some((item) => item.seatId === seatId))
    throw new ApiError(409, "Koltuk bu ucus icin dolu.");

  const key = redisKeys.seatLock(flightId, seatId);
  const lockResult = await redis.set(
    key,
    String(userId),
    "EX",
    LOCK_TTL_SECONDS,
    "NX",
  );
  if (lockResult !== "OK")
    throw new ApiError(409, "Koltuk bu ucus icin gecici olarak secilmis.");
  return {
    flightId,
    seatId,
    expiresInSeconds: LOCK_TTL_SECONDS,
  };
};

const unlock = async ({ flightId, seatId, userId }) => {
  const key = redisKeys.seatLock(flightId, seatId);
  const lockedBy = await redis.get(key);
  if (lockedBy && lockedBy !== String(userId))
    throw new ApiError(
      403,
      "Bu koltuk kilidini sadece secen kullanici kaldirabilir.",
    );
  await redis.del(key);
  return { flightId, seatId, unlocked: true };
};

module.exports = {
  listByAircraft,
  getAvailableByFlight,
  lock,
  unlock,
  getLockedSeatIds,
};
