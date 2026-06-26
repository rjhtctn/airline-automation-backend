const crypto = require("crypto");

const redis = require("../config/redis");
const redisKeys = require("../constants/redisKeys");
const ApiError = require("../utils/ApiError");

const OTP_TTL_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

const PURPOSES = {
  EMAIL_VERIFICATION: "email-verification",
  PASSWORD_RESET: "password-reset",
  EMAIL_CHANGE: "email-change",
};

const createOtp = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = (otp) =>
  crypto.createHash("sha256").update(String(otp)).digest("hex");

const parseRecord = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
};

const createUserOtp = async ({ userId, purpose, payload = null }) => {
  const otp = createOtp();
  const key = redisKeys.authOtp(purpose, userId);
  await redis.set(
    key,
    JSON.stringify({ hash: hashOtp(otp), attempts: 0, payload }),
    "EX",
    OTP_TTL_SECONDS,
  );
  return otp;
};

const consumeUserOtp = async ({ userId, purpose, otp, message }) => {
  const key = redisKeys.authOtp(purpose, userId);
  const record = parseRecord(await redis.get(key));
  if (!record) throw new ApiError(400, message);

  const matches = record.hash === hashOtp(otp);
  if (!matches) {
    const attempts = Number(record.attempts || 0) + 1;
    if (attempts >= MAX_OTP_ATTEMPTS) {
      await redis.del(key);
      throw new ApiError(400, message);
    }
    const ttl =
      typeof redis.ttl === "function" ? await redis.ttl(key) : OTP_TTL_SECONDS;
    await redis.set(
      key,
      JSON.stringify({ ...record, attempts }),
      "EX",
      ttl > 0 ? ttl : OTP_TTL_SECONDS,
    );
    throw new ApiError(400, message);
  }

  await redis.del(key);
  return { userId, payload: record.payload };
};

const createEmailVerificationOtp = (userId) =>
  createUserOtp({ userId, purpose: PURPOSES.EMAIL_VERIFICATION });

const consumeEmailVerificationOtp = async ({ userId, otp }) => {
  const result = await consumeUserOtp({
    userId,
    otp,
    purpose: PURPOSES.EMAIL_VERIFICATION,
    message: "Email dogrulama kodu gecersiz veya suresi dolmus.",
  });
  return result.userId;
};

const createPasswordResetOtp = (userId) =>
  createUserOtp({ userId, purpose: PURPOSES.PASSWORD_RESET });

const consumePasswordResetOtp = async ({ userId, otp }) => {
  const result = await consumeUserOtp({
    userId,
    otp,
    purpose: PURPOSES.PASSWORD_RESET,
    message: "Sifre sifirlama kodu gecersiz veya suresi dolmus.",
  });
  return result.userId;
};

const createEmailChangeOtp = (userId, newEmail) =>
  createUserOtp({ userId, purpose: PURPOSES.EMAIL_CHANGE, payload: { newEmail } });

const consumeEmailChangeOtp = ({ userId, otp }) =>
  consumeUserOtp({
    userId,
    otp,
    purpose: PURPOSES.EMAIL_CHANGE,
    message: "E-posta degistirme kodu gecersiz veya suresi dolmus.",
  });

module.exports = {
  OTP_TTL_SECONDS,
  MAX_OTP_ATTEMPTS,
  PURPOSES,
  hashOtp,
  createEmailVerificationOtp,
  consumeEmailVerificationOtp,
  createPasswordResetOtp,
  consumePasswordResetOtp,
  createEmailChangeOtp,
  consumeEmailChangeOtp,
};
