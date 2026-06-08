const airportService = require("../services/airport.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toAirportDto } = require("../dtos");

const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await airportService.findAll(), toAirportDto),
  ),
);
const findById = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAirportDto(await airportService.findById(req.params.id)),
  ),
);
const create = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAirportDto(await airportService.create(req.body, req.user.id)),
    "Havaalani olusturuldu.",
    201,
  ),
);
const update = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAirportDto(
      await airportService.update(req.params.id, req.body, req.user.id),
    ),
    "Havaalani guncellendi.",
  ),
);
const remove = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toAirportDto(await airportService.remove(req.params.id, req.user.id)),
    "Havaalani pasif hale getirildi.",
  ),
);

module.exports = { findAll, findById, create, update, remove };
