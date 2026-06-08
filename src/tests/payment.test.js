const {
  normalizeCardNumber,
  isValidCardNumber,
  isValidExpiryDate,
  isValidCvv,
  isValidCardHolderName,
} = require("../utils/paymentCardValidator");

describe("payment card validation", () => {
  test("validates card number, expiry date, cvv, and card holder name in one flow", () => {
    const nextYear = new Date().getFullYear() + 1;

    expect(normalizeCardNumber("4242 4242-4242 4242")).toBe("4242424242424242");
    expect(isValidCardNumber("4242 4242 4242 4242")).toBe(true);
    expect(isValidCardNumber("5555 5555 5555 4444")).toBe(true);
    expect(isValidCardNumber("1234 5678 9012 3456")).toBe(false);
    expect(isValidCardNumber("abcd")).toBe(false);

    expect(isValidExpiryDate(`12/${nextYear}`)).toBe(true);
    expect(isValidExpiryDate("00/30")).toBe(false);
    expect(isValidExpiryDate("13/30")).toBe(false);
    expect(isValidExpiryDate("01/20")).toBe(false);

    expect(isValidCvv("123")).toBe(true);
    expect(isValidCvv("1234")).toBe(true);
    expect(isValidCvv("12")).toBe(false);
    expect(isValidCvv("12a")).toBe(false);

    expect(isValidCardHolderName("Rojhat Cetin")).toBe(true);
    expect(isValidCardHolderName("Rojhat")).toBe(false);
    expect(isValidCardHolderName("Rojhat 123")).toBe(false);
  });
});
