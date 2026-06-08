const router = require("express").Router();
const controller = require("../controllers/checkin.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const validation = require("../validations/checkin.validation");

router.post(
  "/",
  authMiddleware,
  validate(validation.create),
  controller.create,
);
router.get(
  "/boarding-pass/:ticketId",
  authMiddleware,
  validate(validation.ticketParam),
  controller.boardingPass,
);
router.delete(
  "/:ticketId",
  authMiddleware,
  validate(validation.ticketParam),
  controller.remove,
);

module.exports = router;
