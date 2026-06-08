const { z, idParam } = require("./common.validation");

const payload = z.object({
  model: z.string().min(2),
  registrationNumber: z.string().min(2),
  seatCapacity: z.number().int().positive(),
});

const create = z.object({ body: payload });

const update = z.object({
  params: idParam.shape.params,
  body: payload.partial(),
});

module.exports = {
  create,
  update,
  idParam,
};
