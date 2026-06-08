const ticketService = require("../services/ticket.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const { mapList, toTicketDto } = require("../dtos");

const findMine = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await ticketService.findMine(req.user.id), toTicketDto),
  ),
);
const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(res, mapList(await ticketService.findAll(), toTicketDto)),
);
const findByTicketNumber = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toTicketDto(
      await ticketService.findByTicketNumber({
        ticketNumber: req.params.ticketNumber,
        user: req.user,
      }),
    ),
  ),
);
const cancel = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toTicketDto(
      await ticketService.cancel({ id: req.params.id, user: req.user }),
    ),
    "Bilet iptal edildi.",
  ),
);

module.exports = { findMine, findAll, findByTicketNumber, cancel };
