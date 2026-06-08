const { z, idParam } = require("./common.validation");

const updateProfile = z.object({
  body: z.object({
    firstName: z.string().min(2).optional(),
    lastName: z.string().min(2).optional(),
    phoneNumber: z.string().optional(),
    passengerProfile: z
      .object({
        nationalId: z.string().optional(),
        passportNumber: z.string().optional(),
        dateOfBirth: z.coerce.date().optional(),
        gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
        nationality: z.string().optional(),
      })
      .optional(),
  }),
});

const updateStatus = z.object({
  params: idParam.shape.params,
  body: z.object({
    isActive: z.boolean(),
  }),
});

const createAdmin = z.object({
  body: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    email: z.email(),
    password: z.string().min(6),
    phoneNumber: z.string().optional(),
  }),
});

module.exports = {
  updateProfile,
  updateStatus,
  createAdmin,
};
