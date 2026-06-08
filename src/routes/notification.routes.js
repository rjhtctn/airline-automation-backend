const router = require("express").Router();
const controller = require("../controllers/notification.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const validation = require("../validations/notification.validation");

router.get("/my", authMiddleware, controller.findMine);
router.patch(
  "/:id/read",
  authMiddleware,
  validate(validation.idParam),
  controller.markRead,
);

module.exports = router;
