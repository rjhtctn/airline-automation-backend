const rateLimit = require("express-rate-limit");

const strictRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  keyGenerator: (req) => (req.user ? req.user.id : req.headers["x-forwarded-for"] || req.socket.remoteAddress),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Cok fazla istek gonderildi. Lutfen daha sonra tekrar deneyin.",
    errors: [],
  },
});

strictRateLimit.adminMutation = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  keyGenerator: (req) => (req.user ? req.user.id : req.headers["x-forwarded-for"] || req.socket.remoteAddress),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Admin islemleri icin cok fazla istek gonderildi. Lutfen daha sonra tekrar deneyin.",
    errors: [],
  },
});

module.exports = strictRateLimit;
