const router = require("express").Router();
const controller = require("../controllers/user.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");
const validation = require("../validations/user.validation");

router.get("/profile", authMiddleware, controller.getProfile);
router.put(
  "/profile",
  authMiddleware,
  validate(validation.updateProfile),
  controller.updateProfile,
);
router.put(
  "/profile/password",
  authMiddleware,
  validate(validation.updatePassword),
  controller.updatePassword,
);
router.post(
  "/profile/email/request",
  authMiddleware,
  rateLimit,
  validate(validation.requestEmailChange),
  controller.requestEmailChange,
);
router.post(
  "/profile/email/confirm",
  authMiddleware,
  rateLimit,
  validate(validation.confirmEmailChange),
  controller.confirmEmailChange,
);

router.get("/", authMiddleware, roleMiddleware("ADMIN"), controller.listUsers);
router.post(
  "/admins",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.createAdmin),
  controller.createAdmin,
);
router.patch(
  "/:id/status",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.updateStatus),
  controller.updateStatus,
);

module.exports = router;
