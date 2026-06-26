const { z, idParam } = require("./common.validation");

const updateProfile = z.object({
  body: z.object({
    firstName: z.string().min(2).optional(),
    lastName: z.string().min(2).optional(),
    phoneNumber: z.string().nullable().optional(),
    passengerProfile: z
      .object({
        nationalId: z.string().nullable().optional(),
        dateOfBirth: z.coerce.date().nullable().optional(),
        gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
        nationality: z.string().nullable().optional(),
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

const requestEmailChange = z.object({
  body: z.object({
    newEmail: z.email(),
  }),
});

const confirmEmailChange = z.object({
  body: z.object({
    otp: z.string().min(6),
  }),
});

const updatePassword = z.object({
  body: z.object({
    oldPassword: z.string().min(6),
    newPassword: z.string().min(6),
  }),
});

module.exports = {
  updateProfile,
  updateStatus,
  createAdmin,
  requestEmailChange,
  confirmEmailChange,
  updatePassword,
};
