const ApiError = require("../utils/ApiError");

const notFoundMiddleware = (req, res, next) => {
  next(new ApiError(404, `${req.originalUrl} route bulunamadi.`));
};

module.exports = notFoundMiddleware;
