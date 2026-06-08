const router = require("express").Router();
const controller = require("../controllers/seat.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const validation = require("../validations/seat.validation");

router.get(
  "/aircraft/:aircraftId",
  validate(validation.aircraftParam),
  controller.listByAircraft,
);
router.get(
  "/available/:flightId",
  validate(validation.flightParam),
  controller.availableByFlight,
);
router.post(
  "/lock",
  authMiddleware,
  validate(validation.lock),
  controller.lock,
);
router.post(
  "/unlock",
  authMiddleware,
  validate(validation.lock),
  controller.unlock,
);

module.exports = router;
