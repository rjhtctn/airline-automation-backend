const { z, idParam } = require("./common.validation");

const ticketNumberParam = z.object({
  params: z.object({ ticketNumber: z.string().min(1) }),
});

module.exports = {
  idParam,
  ticketNumberParam,
};
