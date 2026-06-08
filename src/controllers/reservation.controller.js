const reservationService = require("../services/reservation.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toReservationDto } = require("../dtos");

const create = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toReservationDto(
      await reservationService.create({ ...req.body, userId: req.user.id }),
    ),
    "Rezervasyon olusturuldu.",
    201,
  ),
);
const findMine = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await reservationService.findMine(req.user.id), toReservationDto),
  ),
);
const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await reservationService.findAll(), toReservationDto),
  ),
);
const findById = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toReservationDto(
      await reservationService.findById({ id: req.params.id, user: req.user }),
    ),
  ),
);
const findByCode = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toReservationDto(
      await reservationService.findByCode({
        reservationCode: req.params.reservationCode,
        user: req.user,
      }),
    ),
  ),
);
const cancel = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toReservationDto(
      await reservationService.cancel({ id: req.params.id, user: req.user }),
    ),
    "Rezervasyon iptal edildi.",
  ),
);

module.exports = { create, findMine, findAll, findById, findByCode, cancel };
