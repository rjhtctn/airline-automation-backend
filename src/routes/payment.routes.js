const router = require("express").Router();
const controller = require("../controllers/payment.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");
const validation = require("../validations/payment.validation");

router.post(
  "/pay",
  authMiddleware,
  rateLimit,
  validate(validation.pay),
  controller.pay,
);
router.get("/", authMiddleware, roleMiddleware("ADMIN"), controller.findAll);
router.post(
  "/refund/:reservationId",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.refund),
  controller.refund,
);

module.exports = router;
