const auditLogService = require("../services/auditLog.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toAuditLogDto } = require("../dtos");

const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await auditLogService.findAll(), toAuditLogDto),
  ),
);

module.exports = { findAll };
