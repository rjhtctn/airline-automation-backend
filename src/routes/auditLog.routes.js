const router = require("express").Router();
const controller = require("../controllers/auditLog.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");

router.get("/", authMiddleware, roleMiddleware("ADMIN"), controller.findAll);

module.exports = router;
