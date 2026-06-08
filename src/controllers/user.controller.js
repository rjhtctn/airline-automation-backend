const userService = require("../services/user.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toUserDto } = require("../dtos");

const getProfile = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toUserDto(await userService.getProfile(req.user.id)),
  ),
);

const updateProfile = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toUserDto(await userService.updateProfile(req.user.id, req.body)),
    "Profil guncellendi.",
  ),
);

const listUsers = asyncHandler(async (req, res) =>
  ApiResponse.success(res, mapList(await userService.listUsers(), toUserDto)),
);

const createAdmin = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toUserDto(await userService.createAdmin(req.body, req.user.id)),
    "Admin kullanici olusturuldu.",
    201,
  ),
);

const updateStatus = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toUserDto(
      await userService.updateStatus(
        req.params.id,
        req.body.isActive,
        req.user.id,
      ),
    ),
    "Kullanici durumu guncellendi.",
  ),
);

module.exports = {
  getProfile,
  updateProfile,
  listUsers,
  createAdmin,
  updateStatus,
};
