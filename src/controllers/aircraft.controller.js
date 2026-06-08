const aircraftService = require("../services/aircraft.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toAircraftDto } = require("../dtos");

const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await aircraftService.findAll(), toAircraftDto),
  ),
);
const findById = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAircraftDto(await aircraftService.findById(req.params.id)),
  ),
);
const create = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAircraftDto(await aircraftService.create(req.body, req.user.id)),
    "Ucak olusturuldu.",
    201,
  ),
);
const update = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAircraftDto(
      await aircraftService.update(req.params.id, req.body, req.user.id),
    ),
    "Ucak guncellendi.",
  ),
);
const remove = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAircraftDto(await aircraftService.remove(req.params.id, req.user.id)),
    "Ucak pasif hale getirildi.",
  ),
);

module.exports = { findAll, findById, create, update, remove };
