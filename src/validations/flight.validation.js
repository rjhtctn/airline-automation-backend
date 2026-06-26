const { z, id, idParam, optionalDateString } = require("./common.validation");

const payload = z.object({
  flightNumber: z.string().min(2),
  departureAirportId: id,
  arrivalAirportId: id,
  aircraftId: id,
  departureTime: z.string().min(1),
  arrivalTime: z.string().min(1),
  basePrice: z.number().positive(),
  gate: z.string().nullable().optional(),
  status: z.enum(["SCHEDULED", "DELAYED", "CANCELLED", "COMPLETED"]).optional(),
});

const create = z.object({ body: payload });

const update = z.object({
  params: idParam.shape.params,
  body: payload.partial(),
});

const status = z.object({
  params: idParam.shape.params,
  body: z.object({
    status: z.enum(["SCHEDULED", "DELAYED", "CANCELLED", "COMPLETED"]),
  }),
});

const search = z.object({
  body: z.object({
    departureAirportId: id.optional(),
    arrivalAirportId: id.optional(),
    departureDate: optionalDateString,
  }),
});

module.exports = {
  create,
  update,
  status,
  search,
  idParam,
};
