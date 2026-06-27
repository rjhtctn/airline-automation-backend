const { z, id } = require("./common.validation");

const create = z.object({
  body: z.object({
    ticketId: id,
    seatId: id,
    paymentMethod: z.enum(["CREDIT_CARD", "DEBIT_CARD", "BANK_TRANSFER"]).optional(),
  }),
});

const ticketParam = z.object({
  params: z.object({ ticketId: id }),
});

module.exports = {
  create,
  ticketParam,
};
