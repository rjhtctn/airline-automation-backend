const flightRepository = require("../repositories/flight.repository");
const notificationRepository = require("../repositories/notification.repository");
const reservationRepository = require("../repositories/reservation.repository");
const auditLogService = require("./auditLog.service");
const ApiError = require("../utils/ApiError");

const normalizeFlightPayload = (payload) => ({
  ...payload,
  departureTime: payload.departureTime
    ? new Date(payload.departureTime)
    : undefined,
  arrivalTime: payload.arrivalTime ? new Date(payload.arrivalTime) : undefined,
});

const validateFlightRules = async (payload, excludeFlightId) => {
  if (payload.departureAirportId === payload.arrivalAirportId) {
    throw new ApiError(400, "Kalkis ve varis havaalani ayni olamaz.");
  }
  if (payload.departureTime < new Date())
    throw new ApiError(400, "Gecmis tarihli ucus olusturulamaz.");
  if (payload.arrivalTime <= payload.departureTime)
    throw new ApiError(400, "Varis zamani kalkistan sonra olmalidir.");

  const overlap = await flightRepository.findAircraftOverlap({
    aircraftId: payload.aircraftId,
    departureTime: payload.departureTime,
    arrivalTime: payload.arrivalTime,
    excludeFlightId,
  });
  if (overlap)
    throw new ApiError(409, "Ayni ucak cakisan saatlerde iki ucusa atanamaz.");
};

const findAll = () => flightRepository.findMany();

const search = (payload) => flightRepository.search(payload);

const findById = async (id) => {
  const flight = await flightRepository.findById(id);
  if (!flight) throw new ApiError(404, "Ucus bulunamadi.");
  return flight;
};

const create = async (payload, adminId) => {
  const data = normalizeFlightPayload(payload);
  await validateFlightRules(data);
  const existing = await flightRepository.findByNumber(data.flightNumber);
  if (existing) throw new ApiError(409, "Bu flightNumber zaten kullaniliyor.");
  const flight = await flightRepository.create(data);
  await auditLogService.logAdminAction({
    adminId,
    action: "FLIGHT_CREATED",
    entityName: "Flight",
    entityId: flight.id,
    newValue: flight,
  });
  return flight;
};

const update = async (id, payload, adminId) => {
  const oldValue = await findById(id);
  if (oldValue.status === "COMPLETED")
    throw new ApiError(400, "COMPLETED ucus guncellenemez.");

  const data = normalizeFlightPayload({ ...oldValue, ...payload });
  await validateFlightRules(data, id);
  const updated = await flightRepository.update(
    id,
    normalizeFlightPayload(payload),
  );
  await auditLogService.logAdminAction({
    adminId,
    action: "FLIGHT_UPDATED",
    entityName: "Flight",
    entityId: updated.id,
    oldValue,
    newValue: updated,
  });
  return updated;
};

const updateStatus = async (id, status, adminId) => {
  const oldValue = await findById(id);
  if (oldValue.status === "COMPLETED")
    throw new ApiError(400, "COMPLETED ucus guncellenemez.");
  const updated = await flightRepository.updateStatus(id, status);

  if (["DELAYED", "CANCELLED"].includes(status)) {
    const passengers = await flightRepository.findPassengersForNotification(id);
    const type = status === "DELAYED" ? "FLIGHT_DELAYED" : "FLIGHT_CANCELLED";
    await notificationRepository.createMany(
      passengers.map(({ userId }) => ({
        userId,
        title: status === "DELAYED" ? "Ucus gecikti" : "Ucus iptal edildi",
        message: `${updated.flightNumber} numarali ucusun durumu ${status} olarak guncellendi.`,
        type,
      })),
    );
  }

  await auditLogService.logAdminAction({
    adminId,
    action: "FLIGHT_STATUS_UPDATED",
    entityName: "Flight",
    entityId: updated.id,
    oldValue,
    newValue: updated,
  });
  return updated;
};

const remove = async (id, adminId) => {
  const oldValue = await findById(id);
  
  const activeReservations = await reservationRepository.countActiveSeatsForFlight(id);
  if (activeReservations > 0) {
    throw new ApiError(400, "Aktif rezervasyonu olan ucus silinemez.");
  }

  const removed = await flightRepository.remove(id);
  await auditLogService.logAdminAction({
    adminId,
    action: "FLIGHT_DELETED",
    entityName: "Flight",
    entityId: removed.id,
    oldValue,
    newValue: removed,
  });
  return removed;
};

module.exports = {
  validateFlightRules,
  findAll,
  search,
  findById,
  create,
  update,
  updateStatus,
  remove,
};
