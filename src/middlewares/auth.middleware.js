const redis = require("../config/redis");
const redisKeys = require("../constants/redisKeys");
const userRepository = require("../repositories/user.repository");
const tokenService = require("../services/token.service");
const ApiError = require("../utils/ApiError");

const getBearerToken = (req) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length);
};

const authMiddleware = async (req, res, next) => {
  try {
    const token = getBearerToken(req);
    if (!token) throw new ApiError(401, "Authorization token gerekli.");

    const isBlacklisted = await redis.get(redisKeys.accessBlacklist(token));
    if (isBlacklisted) throw new ApiError(401, "Token gecersiz.");

    const payload = tokenService.verifyAccessToken(token);
    const user = await userRepository.findById(payload.sub);
    if (!user) throw new ApiError(401, "Kullanici bulunamadi.");
    if (!user.isActive) throw new ApiError(403, "Kullanici pasif durumda.");

    req.user = {
      id: user.id,
      role: user.role,
      email: user.email,
    };
    req.accessToken = token;
    return next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    return next(new ApiError(401, "Token gecersiz veya suresi dolmus."));
  }
};

authMiddleware.getBearerToken = getBearerToken;

module.exports = authMiddleware;
