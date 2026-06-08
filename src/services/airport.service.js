const airportRepository = require("../repositories/airport.repository");
const auditLogService = require("./auditLog.service");
const ApiError = require("../utils/ApiError");

const findAll = () => airportRepository.findMany();

const findById = async (id) => {
  const airport = await airportRepository.findById(id);
  if (!airport || !airport.isActive)
    throw new ApiError(404, "Havaalani bulunamadi.");
  return airport;
};

const create = async (payload, adminId) => {
  const airportCode = payload.airportCode.toUpperCase();
  if (airportCode.length !== 3)
    throw new ApiError(400, "airportCode 3 karakter olmalidir.");
  const existing = await airportRepository.findByCode(airportCode);
  if (existing) throw new ApiError(409, "Bu airportCode zaten kullaniliyor.");

  const airport = await airportRepository.create({ ...payload, airportCode });
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRPORT_CREATED",
    entityName: "Airport",
    entityId: airport.id,
    newValue: airport,
  });
  return airport;
};

const update = async (id, payload, adminId) => {
  const oldValue = await findById(id);
  const data = payload.airportCode
    ? { ...payload, airportCode: payload.airportCode.toUpperCase() }
    : payload;
  if (data.airportCode && data.airportCode.length !== 3)
    throw new ApiError(400, "airportCode 3 karakter olmalidir.");
  const updated = await airportRepository.update(id, data);
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRPORT_UPDATED",
    entityName: "Airport",
    entityId: updated.id,
    oldValue,
    newValue: updated,
  });
  return updated;
};

const remove = async (id, adminId) => {
  const oldValue = await findById(id);
  const activeFlightCount = await airportRepository.hasActiveFlights(id);
  if (activeFlightCount > 0) {
    const airport = await airportRepository.softDelete(id);
    await auditLogService.logAdminAction({
      adminId,
      action: "AIRPORT_SOFT_DELETED",
      entityName: "Airport",
      entityId: airport.id,
      oldValue,
      newValue: airport,
    });
    return airport;
  }
  const airport = await airportRepository.softDelete(id);
  await auditLogService.logAdminAction({
    adminId,
    action: "AIRPORT_SOFT_DELETED",
    entityName: "Airport",
    entityId: airport.id,
    oldValue,
    newValue: airport,
  });
  return airport;
};

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};
