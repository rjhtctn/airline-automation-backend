const router = require("express").Router();
const controller = require("../controllers/flight.controller");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");
const validation = require("../validations/flight.validation");

router.get("/", controller.findAll);
router.get("/:id", validate(validation.idParam), controller.findById);
router.post("/search", validate(validation.search), controller.search);
router.post(
  "/",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.create),
  controller.create,
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.update),
  controller.update,
);
router.patch(
  "/:id/status",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.status),
  controller.updateStatus,
);
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("ADMIN"),
  rateLimit.adminMutation,
  validate(validation.idParam),
  controller.remove,
);

module.exports = router;
