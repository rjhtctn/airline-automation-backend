const router = require("express").Router();

router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/airports", require("./airport.routes"));
router.use("/aircrafts", require("./aircraft.routes"));
router.use("/seats", require("./seat.routes"));
router.use("/flights", require("./flight.routes"));
router.use("/reservations", require("./reservation.routes"));
router.use("/payments", require("./payment.routes"));
router.use("/tickets", require("./ticket.routes"));
router.use("/checkins", require("./checkin.routes"));
router.use("/notifications", require("./notification.routes"));
router.use("/reports", require("./report.routes"));
router.use("/audit-logs", require("./auditLog.routes"));

module.exports = router;
