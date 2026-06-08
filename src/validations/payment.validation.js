const { z, id } = require("./common.validation");
const {
  normalizeCardNumber,
  isValidCardNumber,
  isValidExpiryDate,
  isValidCvv,
  isValidCardHolderName,
} = require("../utils/paymentCardValidator");

const pay = z.object({
  body: z.object({
    reservationId: id,
    paymentMethod: z.enum(["CREDIT_CARD", "DEBIT_CARD", "BANK_TRANSFER"]),
    cardNumber: z
      .string()
      .transform(normalizeCardNumber)
      .refine(isValidCardNumber, "Kart numarasi gecersiz."),
    expiryDate: z
      .string()
      .trim()
      .refine(isValidExpiryDate, "Kart son kullanma tarihi gecersiz."),
    cvv: z.string().trim().refine(isValidCvv, "CVV gecersiz."),
    cardHolderName: z
      .string()
      .trim()
      .refine(isValidCardHolderName, "Kart uzerindeki isim soyisim gecersiz."),
  }),
});

const refund = z.object({
  params: z.object({ reservationId: id }),
});

module.exports = {
  pay,
  refund,
};
