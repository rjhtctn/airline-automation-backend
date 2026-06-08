const userRepository = require("../repositories/user.repository");
const tokenService = require("./token.service");
const authOtpService = require("./authOtp.service");
const mailService = require("./mail.service");
const logger = require("../config/logger");
const { hashPassword, comparePassword } = require("../utils/password");
const ApiError = require("../utils/ApiError");

const genericEmailResponse = { emailSent: true };

const toAuthSession = async (user) => {
  const tokens = await tokenService.createTokenPair(user);
  return {
    user,
    ...tokens,
  };
};

const fullName = (user) =>
  [user.firstName, user.lastName].filter(Boolean).join(" ");

const isExpiredAccessPayload = (payload) =>
  typeof payload?.exp === "number" &&
  payload.exp <= Math.floor(Date.now() / 1000);

const sendVerificationEmail = async (user) => {
  const otp = await authOtpService.createEmailVerificationOtp(user.id);
  await mailService.sendEmailVerification({
    to: user.email,
    fullName: fullName(user),
    otp,
  });
};

const sendInformationalEmail = async ({ user, type, send }) => {
  try {
    await send();
  } catch (error) {
    logger.warn("Bilgi emaili gonderilemedi.", {
      type,
      userId: user.id,
      email: user.email,
      error: error.message,
    });
  }
};

const register = async (payload) => {
  const existing = await userRepository.findByEmail(payload.email);
  if (existing) throw new ApiError(409, "Bu email adresi zaten kullaniliyor.");

  const passwordHash = await hashPassword(payload.password);
  const user = await userRepository.createPassenger({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    phoneNumber: payload.phoneNumber,
    passwordHash,
    role: payload.role || "PASSENGER",
  });

  await sendVerificationEmail(user);
  return user;
};

const login = async ({ email, password }) => {
  const user = await userRepository.findAuthByEmail(email);
  if (!user) throw new ApiError(401, "Email veya sifre hatali.");
  if (!user.isActive) throw new ApiError(403, "Kullanici pasif durumda.");
  if (!user.emailVerifiedAt)
    throw new ApiError(403, "Email adresi dogrulanmamis.");

  const validPassword = await comparePassword(password, user.passwordHash);
  if (!validPassword) throw new ApiError(401, "Email veya sifre hatali.");

  return toAuthSession(user);
};

const verifyEmail = async ({ email, otp }) => {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new ApiError(404, "Kullanici bulunamadi.");
  if (user.emailVerifiedAt) return user;
  await authOtpService.consumeEmailVerificationOtp({ userId: user.id, otp });
  const verifiedUser = await userRepository.markEmailVerified(user.id);
  await sendInformationalEmail({
    user: verifiedUser,
    type: "EMAIL_VERIFIED",
    send: () =>
      mailService.sendEmailVerified({
        to: verifiedUser.email,
        fullName: fullName(verifiedUser),
      }),
  });
  return verifiedUser;
};

const resendVerificationEmail = async ({ email }) => {
  const user = await userRepository.findByEmail(email);
  if (user && user.isActive && !user.emailVerifiedAt) {
    await sendVerificationEmail(user);
  }
  return genericEmailResponse;
};

const forgotPassword = async ({ email }) => {
  const user = await userRepository.findByEmail(email);
  if (user && user.isActive) {
    const otp = await authOtpService.createPasswordResetOtp(user.id);
    await mailService.sendPasswordReset({
      to: user.email,
      fullName: fullName(user),
      otp,
    });
  }
  return genericEmailResponse;
};

const resetPassword = async ({ email, otp, newPassword }) => {
  const user = await userRepository.findAuthByEmail(email);
  if (!user || !user.isActive)
    throw new ApiError(
      400,
      "Sifre sifirlama kodu gecersiz veya suresi dolmus.",
    );

  await authOtpService.consumePasswordResetOtp({ userId: user.id, otp });
  const passwordHash = await hashPassword(newPassword);
  await userRepository.updatePasswordHash(user.id, passwordHash);
  await tokenService.revokeAllRefreshTokensForUser(user.id);
  await sendInformationalEmail({
    user,
    type: "PASSWORD_CHANGED",
    send: () =>
      mailService.sendPasswordChanged({
        to: user.email,
        fullName: fullName(user),
      }),
  });
  return { passwordReset: true };
};

const refreshToken = async ({
  expiredAccessToken,
  refreshToken: refreshTokenValue,
}) => {
  if (!expiredAccessToken)
    throw new ApiError(401, "Authorization header icinde accessToken gerekli.");
  if (!refreshTokenValue) throw new ApiError(400, "Refresh token gerekli.");
  if (await tokenService.isAccessTokenBlacklisted(expiredAccessToken)) {
    throw new ApiError(401, "Access token daha once kullanilmis.");
  }

  let accessPayload;
  try {
    accessPayload =
      tokenService.verifyAccessTokenIgnoreExpiration(expiredAccessToken);
  } catch (error) {
    throw new ApiError(401, "Access token okunamadi.");
  }
  if (!accessPayload?.sub) throw new ApiError(401, "Access token okunamadi.");
  if (!isExpiredAccessPayload(accessPayload)) {
    throw new ApiError(400, "Access token henuz suresi dolmamis.");
  }

  let refreshPayload;
  try {
    refreshPayload = tokenService.verifyRefreshToken(refreshTokenValue);
  } catch (error) {
    throw new ApiError(401, "Refresh token gecersiz.");
  }
  if (refreshPayload.sub !== accessPayload.sub) {
    throw new ApiError(401, "Refresh token kullanici ile eslesmiyor.");
  }

  const stored = await tokenService.isStoredRefreshToken(
    refreshPayload,
    refreshTokenValue,
  );
  if (!stored) {
    await Promise.all([
      tokenService.blacklistAccessToken(expiredAccessToken),
      tokenService.revokeAllTokensForUser(refreshPayload.sub),
    ]);
    throw new ApiError(
      401,
      "Refresh token gecersiz. Guvenlik nedeniyle tum oturumlar sonlandirildi.",
    );
  }

  const user = await userRepository.findAuthById(refreshPayload.sub);
  if (!user || !user.isActive)
    throw new ApiError(401, "Kullanici bulunamadi veya pasif.");
  if (!user.emailVerifiedAt)
    throw new ApiError(401, "Email adresi dogrulanmamis.");

  await tokenService.revokeRefreshToken(refreshPayload);
  await tokenService.blacklistAccessToken(expiredAccessToken);
  return toAuthSession(user);
};

const logout = async ({ accessToken, refreshToken }) => {
  if (accessToken) await tokenService.blacklistAccessToken(accessToken);
  if (refreshToken) {
    const payload = tokenService.decodeRefreshTokenForRevoke(refreshToken);
    await tokenService.revokeRefreshToken(payload);
  }
  return { loggedOut: true };
};

module.exports = {
  register,
  login,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  refreshToken,
  logout,
};
