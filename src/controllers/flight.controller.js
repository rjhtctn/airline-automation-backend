const flightService = require("../services/flight.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toFlightDto } = require("../dtos");

const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(res, mapList(await flightService.findAll(), toFlightDto)),
);
const findById = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightDto(await flightService.findById(req.params.id)),
  ),
);
const search = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await flightService.search(req.body), toFlightDto),
  ),
);
const create = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightDto(await flightService.create(req.body, req.user.id)),
    "Ucus olusturuldu.",
    201,
  ),
);
const update = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightDto(
      await flightService.update(req.params.id, req.body, req.user.id),
    ),
    "Ucus guncellendi.",
  ),
);
const updateStatus = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightDto(
      await flightService.updateStatus(
        req.params.id,
        req.body.status,
        req.user.id,
      ),
    ),
    "Ucus durumu guncellendi.",
  ),
);
const remove = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightDto(await flightService.remove(req.params.id, req.user.id)),
    "Ucus silindi.",
  ),
);

module.exports = {
  findAll,
  findById,
  search,
  create,
  update,
  updateStatus,
  remove,
};
