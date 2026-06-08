const router = require("express").Router();
const controller = require("../controllers/ticket.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const validation = require("../validations/ticket.validation");

router.get("/my", authMiddleware, controller.findMine);
router.get("/", authMiddleware, roleMiddleware("ADMIN"), controller.findAll);
router.get(
  "/:ticketNumber",
  authMiddleware,
  validate(validation.ticketNumberParam),
  controller.findByTicketNumber,
);
router.delete(
  "/:id",
  authMiddleware,
  validate(validation.idParam),
  controller.cancel,
);

module.exports = router;
