const { z, idParam } = require("./common.validation");

const payload = z.object({
  airportName: z.string().min(2),
  airportCode: z.string().length(3),
  city: z.string().min(2),
  country: z.string().min(2),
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
