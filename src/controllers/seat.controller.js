const seatService = require("../services/seat.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toSeatDto, toSeatLockDto } = require("../dtos");

const listByAircraft = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await seatService.listByAircraft(req.params.aircraftId), toSeatDto),
  ),
);
const availableByFlight = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(
      await seatService.getAvailableByFlight(req.params.flightId),
      toSeatDto,
    ),
  ),
);
const lock = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toSeatLockDto(await seatService.lock({ ...req.body, userId: req.user.id })),
    "Koltuk gecici olarak secildi.",
  ),
);
const unlock = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toSeatLockDto(
      await seatService.unlock({ ...req.body, userId: req.user.id }),
    ),
    "Koltuk secimi kaldirildi.",
  ),
);

module.exports = { listByAircraft, availableByFlight, lock, unlock };
