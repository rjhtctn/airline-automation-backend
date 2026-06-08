const notificationService = require("../services/notification.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toNotificationDto } = require("../dtos");

const findMine = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await notificationService.findMine(req.user.id), toNotificationDto),
  ),
);
const markRead = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toNotificationDto(
      await notificationService.markRead({
        id: req.params.id,
        userId: req.user.id,
      }),
    ),
    "Bildirim okundu.",
  ),
);

module.exports = { findMine, markRead };
