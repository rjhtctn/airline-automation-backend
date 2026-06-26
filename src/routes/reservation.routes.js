const router = require("express").Router();
const controller = require("../controllers/reservation.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const validation = require("../validations/reservation.validation");
const strictRateLimit = require("../middlewares/rateLimit.middleware");

router.post(
  "/",
  authMiddleware,
  validate(validation.create),
  controller.create,
);
router.get("/my", authMiddleware, controller.findMine);
router.get("/", authMiddleware, roleMiddleware("ADMIN"), controller.findAll);
router.get(
  "/code/:reservationCode",
  authMiddleware,
  validate(validation.codeParam),
  controller.findByCode,
);
router.get(
  "/:id",
  authMiddleware,
  validate(validation.idParam),
  controller.findById,
);
router.delete(
  "/:id",
  authMiddleware,
  strictRateLimit,
  validate(validation.idParam),
  controller.cancel,
);

module.exports = router;
