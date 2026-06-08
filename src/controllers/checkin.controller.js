const checkinService = require("../services/checkin.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { toCheckInDto } = require("../dtos");

const create = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toCheckInDto(
      await checkinService.create({ ...req.body, userId: req.user.id }),
    ),
    "Check-in tamamlandi.",
    201,
  ),
);
const boardingPass = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toCheckInDto(
      await checkinService.boardingPass({
        ticketId: req.params.ticketId,
        user: req.user,
      }),
    ),
  ),
);
const remove = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toCheckInDto(
      await checkinService.remove({
        ticketId: req.params.ticketId,
        user: req.user,
      }),
    ),
    "Check-in iptal edildi.",
  ),
);

module.exports = { create, boardingPass, remove };
