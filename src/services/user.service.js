const userRepository = require("../repositories/user.repository");
const auditLogService = require("./auditLog.service");
const authOtpService = require("./authOtp.service");
const mailService = require("./mail.service");
const { hashPassword, comparePassword } = require("../utils/password");
const ApiError = require("../utils/ApiError");

const getProfile = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new ApiError(404, "Kullanici bulunamadi.");
  return user;
};

const updateProfile = async (userId, payload) => {
  const existing = await userRepository.findById(userId);
  if (!existing) throw new ApiError(404, "Kullanici bulunamadi.");
  return userRepository.updateProfile(userId, payload);
};

const listUsers = () => userRepository.list();

const createAdmin = async (payload, adminId) => {
  const existing = await userRepository.findByEmail(payload.email);
  if (existing) throw new ApiError(409, "Bu email adresi zaten kullaniliyor.");

  const admin = await userRepository.createAdmin({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    phoneNumber: payload.phoneNumber,
    passwordHash: await hashPassword(payload.password),
    emailVerifiedAt: new Date(),
  });

  await auditLogService.logAdminAction({
    adminId,
    action: "ADMIN_CREATED",
    entityName: "User",
    entityId: admin.id,
    oldValue: null,
    newValue: admin,
  });

  return admin;
};

const updateStatus = async (id, isActive, adminId) => {
  const existing = await userRepository.findById(id);
  if (!existing) throw new ApiError(404, "Kullanici bulunamadi.");
  if (id === adminId && isActive === false) {
    throw new ApiError(400, "Kullanici kendi hesabini pasif edemez.");
  }
  const updated = await userRepository.updateStatus(id, isActive);
  await auditLogService.logAdminAction({
    adminId,
    action: "USER_STATUS_UPDATED",
    entityName: "User",
    entityId: updated.id,
    oldValue: existing,
    newValue: updated,
  });
  return updated;
};

const requestEmailChange = async (userId, newEmail) => {
  const existing = await userRepository.findByEmail(newEmail);
  if (existing) throw new ApiError(409, "Bu e-posta adresi zaten kullanimda.");

  const user = await userRepository.findById(userId);
  if (!user) throw new ApiError(404, "Kullanici bulunamadi.");

  const otp = await authOtpService.createEmailChangeOtp(userId, newEmail);
  await mailService.sendEmailVerification({
    to: newEmail,
    fullName: `${user.firstName} ${user.lastName}`,
    otp,
  });
};

const confirmEmailChange = async (userId, otp) => {
  const result = await authOtpService.consumeEmailChangeOtp({ userId, otp });
  const newEmail = result.payload?.newEmail;

  if (!newEmail) throw new ApiError(400, "Yeni e-posta adresi bulunamadi.");

  const existing = await userRepository.findByEmail(newEmail);
  if (existing) throw new ApiError(409, "Bu e-posta adresi baska bir hesaba atanmis.");

  return userRepository.updateEmail(userId, newEmail);
};

const changePassword = async (userId, oldPassword, newPassword) => {
  const user = await userRepository.findAuthById(userId);
  if (!user) throw new ApiError(404, "Kullanici bulunamadi.");

  const isMatch = await comparePassword(oldPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, "Mevcut sifre hatali.");
  }

  const newPasswordHash = await hashPassword(newPassword);
  return userRepository.updatePasswordHash(userId, newPasswordHash);
};

module.exports = {
  getProfile,
  updateProfile,
  listUsers,
  createAdmin,
  updateStatus,
  requestEmailChange,
  confirmEmailChange,
  changePassword,
};
