const aircraftRepository = require("../repositories/aircraft.repository");
const auditLogService = require("./auditLog.service");
const ApiError = require("../utils/ApiError");

const seatLetters = ["A", "B", "C", "D"];

const buildSeats = (seatCapacity) => {
  const seats = [];
  for (let index = 0; index < seatCapacity; index += 1) {
    const row = Math.floor(index / seatLetters.length) + 1;
    const letter = seatLetters[index % seatLetters.length];
    let seatClass = "ECONOMY";
    if (row === 1) seatClass = "FIRST_CLASS";
    else if (row <= 4) seatClass = "BUSINESS";
    seats.push({ seatNumber: `${row}${letter}`, seatClass });
  }
  return seats;
};

const findAll = () => aircraftRepository.findMany();

const findById = async (id) => {
  const aircraft = await aircraftRepository.findById(id);
  if (!aircraft || !aircraft.isActive)
    throw new ApiError(404, "Ucak bulunamadi.");
  return aircraft;
};

const create = async (payload, adminId) => {
  if (payload.seatCapacity <= 0)
    throw new ApiError(400, "seatCapacity 0'dan buyuk olmalidir.");
  const existing = await aircraftRepository.findByRegistration(
    payload.registrationNumber,
  );
  if (existing)
    throw new ApiError(409, "Bu registrationNumber zaten kullaniliyor.");

  const aircraft = await aircraftRepository.createWithSeats(
    payload,
    buildSeats(payload.seatCapacity),
  );
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRCRAFT_CREATED",
    entityName: "Aircraft",
    entityId: aircraft.id,
    newValue: aircraft,
  });
  return aircraft;
};

const update = async (id, payload, adminId) => {
  const oldValue = await findById(id);
  if (payload.seatCapacity && payload.seatCapacity < oldValue.seatCapacity) {
    throw new ApiError(
      400,
      "seatCapacity mevcut koltuk sayisinin altina dusurulemez.",
    );
  }
  if (payload.seatCapacity && payload.seatCapacity > oldValue.seats.length) {
    const existingSeatNumbers = new Set(
      oldValue.seats.map((seat) => seat.seatNumber),
    );
    const missingSeats = buildSeats(payload.seatCapacity).filter(
      (seat) => !existingSeatNumbers.has(seat.seatNumber),
    );
    if (missingSeats.length)
      await aircraftRepository.addSeats(id, missingSeats);
  }
  const aircraft = await aircraftRepository.update(id, payload);
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRCRAFT_UPDATED",
    entityName: "Aircraft",
    entityId: aircraft.id,
    oldValue,
    newValue: aircraft,
  });
  return aircraft;
};

const remove = async (id, adminId) => {
  const oldValue = await findById(id);
  const activeFlightCount = await aircraftRepository.hasActiveFlights(id);
  if (activeFlightCount > 0) {
    const aircraft = await aircraftRepository.softDelete(id);
    await auditLogService.logAdminAction({
      adminId,
      action: "AIRCRAFT_SOFT_DELETED",
      entityName: "Aircraft",
      entityId: aircraft.id,
      oldValue,
      newValue: aircraft,
    });
    return aircraft;
  }
  const aircraft = await aircraftRepository.softDelete(id);
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRCRAFT_SOFT_DELETED",
    entityName: "Aircraft",
    entityId: aircraft.id,
    oldValue,
    newValue: aircraft,
  });
  return aircraft;
};

module.exports = {
  buildSeats,
  findAll,
  findById,
  create,
  update,
  remove,
};
