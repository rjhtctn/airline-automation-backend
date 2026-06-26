const crypto = require("crypto");

const randomPart = () =>
  crypto.randomBytes(3).toString("hex").toUpperCase();

const formatDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
};

const generateTicketNumber = () => `TCK-${formatDate()}-${randomPart()}`;

module.exports = generateTicketNumber;
