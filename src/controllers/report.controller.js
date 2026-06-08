const reportService = require("../services/report.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const {
  toDashboardReportDto,
  toFlightOccupancyReportDto,
  toSalesReportDto,
} = require("../dtos");

const dashboard = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toDashboardReportDto(await reportService.dashboard()),
  ),
);
const sales = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toSalesReportDto(
      await reportService.sales(req.validatedQuery || req.query),
    ),
  ),
);
const flightOccupancy = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toFlightOccupancyReportDto(
      await reportService.flightOccupancy(req.validatedQuery || req.query),
    ),
  ),
);

module.exports = { dashboard, sales, flightOccupancy };
