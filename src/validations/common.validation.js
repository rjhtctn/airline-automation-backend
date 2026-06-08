const { z } = require("zod");

const id = z.uuid();

const idParam = z.object({
  params: z.object({ id }),
});

const optionalDateString = z.string().min(1).optional();

module.exports = {
  z,
  id,
  idParam,
  optionalDateString,
};
