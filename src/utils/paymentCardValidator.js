const normalizeCardNumber = (cardNumber = "") =>
  String(cardNumber).replace(/[\s-]/g, "");

const isValidLuhn = (value) => {
  let sum = 0;
  let shouldDouble = false;

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
};

const isValidCardNumber = (cardNumber) => {
  const normalized = normalizeCardNumber(cardNumber);
  return /^\d{12,19}$/.test(normalized) && isValidLuhn(normalized);
};

const parseExpiryDate = (expiryDate = "") => {
  const match = String(expiryDate)
    .trim()
    .match(/^(\d{2})\/(\d{2}|\d{4})$/);
  if (!match) return null;

  const month = Number(match[1]);
  const yearPart = match[2];
  const year =
    yearPart.length === 2 ? 2000 + Number(yearPart) : Number(yearPart);

  if (month < 1 || month > 12) return null;
  return { month, year };
};

const isValidExpiryDate = (expiryDate) => {
  const parsed = parseExpiryDate(expiryDate);
  if (!parsed) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  return (
    parsed.year > currentYear ||
    (parsed.year === currentYear && parsed.month >= currentMonth)
  );
};

const isValidCvv = (cvv = "") => /^\d{3,4}$/.test(String(cvv));

const isValidCardHolderName = (cardHolderName = "") => {
  const normalized = String(cardHolderName).trim().replace(/\s+/g, " ");
  return (
    normalized.length >= 3 &&
    normalized.length <= 100 &&
    /^[^\d<>]+$/.test(normalized) &&
    normalized.split(" ").length >= 2
  );
};

module.exports = {
  normalizeCardNumber,
  isValidCardNumber,
  isValidExpiryDate,
  isValidCvv,
  isValidCardHolderName,
};
