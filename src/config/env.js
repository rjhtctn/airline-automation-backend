require("dotenv").config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return ["true", "1", "yes"].includes(String(value).toLowerCase());
};

const env = {
  nodeEnv: process.env.NODE_ENV,
  port: toNumber(process.env.PORT),
  host: process.env.HOST,
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN,
  refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN,
  bcryptSaltRounds: toNumber(process.env.BCRYPT_SALT_ROUNDS),
  corsOrigin: process.env.CORS_ORIGIN,
  smtpHost: process.env.SMTP_HOST,
  smtpPort: toNumber(process.env.SMTP_PORT),
  smtpSecure: toBoolean(process.env.SMTP_SECURE, false),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  mailFrom: process.env.MAIL_FROM || process.env.SMTP_USER,
};

const defaultSecrets = new Set([
  "access_secret_change_me",
  "refresh_secret_change_me",
]);

if (env.nodeEnv === "production") {
  if (
    defaultSecrets.has(env.jwtAccessSecret) ||
    defaultSecrets.has(env.jwtRefreshSecret)
  ) {
    throw new Error("Production ortaminda default JWT secret kullanilamaz.");
  }
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass || !env.mailFrom) {
    throw new Error("Production ortaminda SMTP ayarlari zorunludur.");
  }
}

module.exports = env;
