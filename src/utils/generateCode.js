const crypto = require("crypto");

const randomPart = (length = 6) =>
  crypto
    .randomBytes(Math.ceil(length / 2))
    .toString("hex")
    .slice(0, length)
    .toUpperCase();

const generateCode = (prefix = "RSV") => `${prefix}-${randomPart(6)}`;

module.exports = generateCode;
