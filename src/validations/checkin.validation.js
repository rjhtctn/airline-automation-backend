const { z, id } = require("./common.validation");

const create = z.object({
  body: z.object({
    ticketId: id,
    seatId: id,
  }),
});

const ticketParam = z.object({
  params: z.object({ ticketId: id }),
});

module.exports = {
  create,
  ticketParam,
};
