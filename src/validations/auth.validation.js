const { z } = require("./common.validation");

const register = z.object({
  body: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    email: z.email(),
    password: z.string().min(6),
    phoneNumber: z.string().optional(),
  }),
});

const login = z.object({
  body: z.object({
    email: z.email(),
    password: z.string().min(1),
  }),
});

const verifyEmail = z.object({
  body: z.object({
    email: z.email(),
    otp: z.string().regex(/^\d{6}$/),
  }),
});

const resendVerificationEmail = z.object({
  body: z.object({
    email: z.email(),
  }),
});

const forgotPassword = z.object({
  body: z.object({
    email: z.email(),
  }),
});

const resetPassword = z.object({
  body: z.object({
    email: z.email(),
    otp: z.string().regex(/^\d{6}$/),
    newPassword: z.string().min(6),
  }),
});

const refreshToken = z.object({
  body: z.object({
    refreshToken: z.string().min(1),
  }),
});

const logout = z.object({
  body: z.object({
    refreshToken: z.string().min(1).optional(),
  }),
});

module.exports = {
  register,
  login,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  refreshToken,
  logout,
};
