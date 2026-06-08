const router = require("express").Router();
const controller = require("../controllers/auth.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");
const validation = require("../validations/auth.validation");

router.post(
  "/register",
  rateLimit,
  validate(validation.register),
  controller.register,
);
router.post("/login", rateLimit, validate(validation.login), controller.login);
router.post(
  "/verify-email",
  rateLimit,
  validate(validation.verifyEmail),
  controller.verifyEmail,
);
router.post(
  "/resend-verification-email",
  rateLimit,
  validate(validation.resendVerificationEmail),
  controller.resendVerificationEmail,
);
router.post(
  "/forgot-password",
  rateLimit,
  validate(validation.forgotPassword),
  controller.forgotPassword,
);
router.post(
  "/reset-password",
  rateLimit,
  validate(validation.resetPassword),
  controller.resetPassword,
);
router.post(
  "/refresh-token",
  validate(validation.refreshToken),
  controller.refreshToken,
);
router.post(
  "/logout",
  authMiddleware,
  validate(validation.logout),
  controller.logout,
);

module.exports = router;
