const { z, id } = require("./common.validation");

const aircraftParam = z.object({
  params: z.object({ aircraftId: id }),
});

const flightParam = z.object({
  params: z.object({ flightId: id }),
});

const lock = z.object({
  body: z.object({
    flightId: id,
    seatId: id,
  }),
});

module.exports = {
  aircraftParam,
  flightParam,
  lock,
};
