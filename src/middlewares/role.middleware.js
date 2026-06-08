const ApiError = require("../utils/ApiError");

const roleMiddleware =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new ApiError(401, "Kimlik dogrulama gerekli."));
    if (!roles.includes(req.user.role))
      return next(new ApiError(403, "Bu islem icin yetkiniz yok."));
    return next();
  };

module.exports = roleMiddleware;
