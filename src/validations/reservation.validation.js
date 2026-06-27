const { z, id, idParam } = require("./common.validation");

const passenger = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  nationalId: z.string().nullable().optional(),
  dateOfBirth: z.coerce.date().nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
});

const create = z.object({
  body: z.object({
    flightId: id,
    passengers: z.array(passenger).min(1).max(9),
<<<<<<< HEAD
    seatClass: z.enum(["ECONOMY", "BUSINESS", "FIRST_CLASS"]).optional(),
=======
>>>>>>> 8b97e9d (refactor: update database schema, repository layers, and business logic for airline automation)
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
