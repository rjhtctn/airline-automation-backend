const authService = require("../services/auth.service");
const authMiddleware = require("../middlewares/auth.middleware");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { toAuthSessionDto, toUserDto } = require("../dtos");

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  return ApiResponse.success(
    res,
    toUserDto(data),
    "Kayit basarili. Email dogrulama mesaji gonderildi.",
    201,
  );
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  return ApiResponse.success(res, toAuthSessionDto(data), "Giris basarili.");
});

const refreshToken = asyncHandler(async (req, res) => {
  const expiredAccessToken = authMiddleware.getBearerToken(req);
  const data = await authService.refreshToken({
    expiredAccessToken,
    refreshToken: req.body.refreshToken,
  });
  return ApiResponse.success(res, toAuthSessionDto(data), "Token yenilendi.");
});

const verifyEmail = asyncHandler(async (req, res) => {
  const data = await authService.verifyEmail(req.body);
  return ApiResponse.success(res, toUserDto(data), "Email adresi dogrulandi.");
});

const resendVerificationEmail = asyncHandler(async (req, res) => {
  const data = await authService.resendVerificationEmail(req.body);
  return ApiResponse.success(res, data, "Email dogrulama mesaji gonderildi.");
});

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body);
  return ApiResponse.success(res, data, "Sifre sifirlama mesaji gonderildi.");
});

const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body);
  return ApiResponse.success(res, data, "Sifre guncellendi.");
});

const logout = asyncHandler(async (req, res) => {
  const accessToken = authMiddleware.getBearerToken(req);
  const data = await authService.logout({
    accessToken,
    refreshToken: req.body.refreshToken,
  });
  return ApiResponse.success(res, data, "Cikis basarili.");
});

module.exports = {
  register,
  login,
  refreshToken,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  logout,
};
