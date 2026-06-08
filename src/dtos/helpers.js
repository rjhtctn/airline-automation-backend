const toIsoDate = (value) => {
  if (!value) return value;
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
};

const toNumber = (value) => {
  if (value === null || value === undefined) return value;
  if (typeof value === "number") return value;
  if (typeof value.toNumber === "function") return value.toNumber();
  const parsed = Number(value);
  return Number.isNaN(parsed) ? value : parsed;
};

const pickDefined = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined),
  );

const mapList = (items, mapper) =>
  Array.isArray(items) ? items.map(mapper) : [];

module.exports = {
  toIsoDate,
  toNumber,
  pickDefined,
  mapList,
};
