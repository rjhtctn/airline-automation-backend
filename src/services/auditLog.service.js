const auditLogRepository = require("../repositories/auditLog.repository");

const logAdminAction = async ({
  adminId,
  action,
  entityName,
  entityId,
  oldValue,
  newValue,
}) => {
  if (!adminId) return null;
  return auditLogRepository.create({
    adminId,
    action,
    entityName,
    entityId,
    oldValue,
    newValue,
  });
};

const findAll = () => auditLogRepository.findAll();

module.exports = {
  logAdminAction,
  findAll,
};
