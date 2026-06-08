const { z, id, idParam } = require("./common.validation");

const passenger = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  nationalId: z.string().optional(),
  passportNumber: z.string().optional(),
  dateOfBirth: z.coerce.date().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
});

const create = z.object({
  body: z.object({
    flightId: id,
    passengers: z.array(passenger).min(1),
  }),
});

const codeParam = z.object({
  params: z.object({ reservationCode: z.string().min(1) }),
});

module.exports = {
  create,
  idParam,
  codeParam,
};
