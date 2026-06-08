const router = require("express").Router();
const controller = require("../controllers/report.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const validation = require("../validations/report.validation");

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("ADMIN"),
  controller.dashboard,
);
router.get(
  "/sales",
  authMiddleware,
  roleMiddleware("ADMIN"),
  validate(validation.rangeQuery),
  controller.sales,
);
router.get(
  "/flight-occupancy",
  authMiddleware,
  roleMiddleware("ADMIN"),
  validate(validation.rangeQuery),
  controller.flightOccupancy,
);

module.exports = router;
