const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const env = require("../config/env");
const redis = require("../config/redis");
const redisKeys = require("../constants/redisKeys");

const TOKEN_TYPES = {
  ACCESS: "access",
  REFRESH: "refresh",
};

const parseDurationToSeconds = (value) => {
  const match = String(value).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * multipliers[unit];
};

const buildPayload = (user, jti, typ) => ({
  sub: String(user.id),
  jti,
  typ,
});

const assertTokenType = (payload, typ) => {
  if (payload?.typ !== typ) {
    throw new Error("invalid token type");
  }
  return payload;
};

const scanKeys = async (pattern) => {
  const keys = [];
  let cursor = "0";
  do {
    const [nextCursor, batch] = await redis.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      100,
    );
    cursor = nextCursor;
    keys.push(...batch);
  } while (cursor !== "0");
  return keys;
};

const deleteKeys = async (keys) => {
  if (keys.length) await redis.del(...keys);
};

const createAccessToken = async (user) => {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    buildPayload(user, jti, TOKEN_TYPES.ACCESS),
    env.jwtAccessSecret,
    {
      expiresIn: env.accessTokenExpiresIn,
    },
  );
  await redis.set(
    redisKeys.accessToken(user.id, jti),
    token,
    "EX",
    parseDurationToSeconds(env.accessTokenExpiresIn),
  );
  return token;
};

const createRefreshToken = async (user) => {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    buildPayload(user, jti, TOKEN_TYPES.REFRESH),
    env.jwtRefreshSecret,
    {
      expiresIn: env.refreshTokenExpiresIn,
    },
  );
  await redis.set(
    redisKeys.refreshToken(user.id, jti),
    token,
    "EX",
    parseDurationToSeconds(env.refreshTokenExpiresIn),
  );
  return token;
};

const createTokenPair = async (user) => ({
  accessToken: await createAccessToken(user),
  refreshToken: await createRefreshToken(user),
});

const verifyAccessToken = (token) =>
  assertTokenType(jwt.verify(token, env.jwtAccessSecret), TOKEN_TYPES.ACCESS);

const verifyRefreshToken = (token) =>
  assertTokenType(jwt.verify(token, env.jwtRefreshSecret), TOKEN_TYPES.REFRESH);

const verifyAccessTokenIgnoreExpiration = (token) =>
  assertTokenType(
    jwt.verify(token, env.jwtAccessSecret, { ignoreExpiration: true }),
    TOKEN_TYPES.ACCESS,
  );

const decodeToken = (token) => jwt.decode(token);

const decodeRefreshTokenForRevoke = (token) => {
  try {
    return verifyRefreshToken(token);
  } catch (error) {
    return decodeToken(token);
  }
};

const revokeRefreshToken = async (payload) => {
  if (payload?.sub && payload?.jti) {
    await redis.del(redisKeys.refreshToken(payload.sub, payload.jti));
  }
};

const revokeAllRefreshTokensForUser = async (userId) => {
  await deleteKeys(await scanKeys(redisKeys.refreshTokenPattern(userId)));
};

const isStoredRefreshToken = async (payload, token) => {
  if (!payload?.sub || !payload?.jti) return false;
  const stored = await redis.get(
    redisKeys.refreshToken(payload.sub, payload.jti),
  );
  return stored === token;
};

const blacklistAccessToken = async (token) => {
  const payload = decodeToken(token);
  const now = Math.floor(Date.now() / 1000);
  let ttl = parseDurationToSeconds(env.accessTokenExpiresIn);
  if (payload?.exp) {
    ttl =
      payload.exp > now
        ? payload.exp - now
        : parseDurationToSeconds(env.refreshTokenExpiresIn);
  }
  await redis.set(redisKeys.accessBlacklist(token), "1", "EX", ttl);
  if (payload?.sub && payload?.jti) {
    await redis.del(redisKeys.accessToken(payload.sub, payload.jti));
  }
};

const isAccessTokenBlacklisted = async (token) =>
  Boolean(await redis.get(redisKeys.accessBlacklist(token)));

const revokeAllAccessTokensForUser = async (userId) => {
  const keys = await scanKeys(redisKeys.accessTokenPattern(userId));
  const tokens = await Promise.all(keys.map((key) => redis.get(key)));
  await Promise.all(
    tokens.filter(Boolean).map((token) => blacklistAccessToken(token)),
  );
  await deleteKeys(keys);
};

const revokeAllTokensForUser = async (userId) => {
  await revokeAllRefreshTokensForUser(userId);
  await revokeAllAccessTokensForUser(userId);
};

module.exports = {
  createAccessToken,
  createRefreshToken,
  createTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
  verifyAccessTokenIgnoreExpiration,
  decodeToken,
  decodeRefreshTokenForRevoke,
  revokeRefreshToken,
  revokeAllRefreshTokensForUser,
  revokeAllAccessTokensForUser,
  revokeAllTokensForUser,
  isStoredRefreshToken,
  blacklistAccessToken,
  isAccessTokenBlacklisted,
  parseDurationToSeconds,
};
