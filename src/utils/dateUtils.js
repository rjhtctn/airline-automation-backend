const addMinutes = (date, minutes) =>
  new Date(date.getTime() + minutes * 60 * 1000);

const hoursBefore = (date, hours) =>
  new Date(date.getTime() - hours * 60 * 60 * 1000);

const isBetween = (date, start, end) => date >= start && date <= end;

module.exports = {
  addMinutes,
  hoursBefore,
  isBetween,
};
