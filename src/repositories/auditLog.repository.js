const prisma = require("../config/prisma");

const toJsonValue = (value) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function") return undefined;
  if (Array.isArray(value)) return value.map(toJsonValue);
  if (typeof value === "object") {
    if (
      value.constructor?.name === "Decimal" ||
      (Array.isArray(value.d) &&
        typeof value.e === "number" &&
        typeof value.s === "number" &&
        typeof value.toString === "function")
    ) {
      return Number(value.toString());
    }
    return Object.entries(value).reduce((acc, [key, item]) => {
      const jsonValue = toJsonValue(item);
      if (jsonValue !== undefined) acc[key] = jsonValue;
      return acc;
    }, {});
  }
  return value;
};

const create = ({
  adminId,
  action,
  entityName,
  entityId,
  oldValue,
  newValue,
}) =>
  prisma.auditLog.create({
    data: {
      adminId,
      action,
      entityName,
      entityId: entityId || null,
      oldValue: toJsonValue(oldValue),
      newValue: toJsonValue(newValue),
    },
  });

const findAll = () =>
  prisma.auditLog.findMany({
    include: {
      admin: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

module.exports = {
  create,
  findAll,
};
