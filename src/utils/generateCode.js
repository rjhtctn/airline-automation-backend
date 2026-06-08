const randomPart = (length = 6) =>
  Math.random()
    .toString(36)
    .slice(2, 2 + length)
    .toUpperCase();

const generateCode = (prefix = "RSV") => `${prefix}-${randomPart(6)}`;

module.exports = generateCode;
