const paymentService = require("../services/payment.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const {
  mapList,
  toPaymentDto,
  toReservationDto,
  toTicketDto,
} = require("../dtos");

const pay = asyncHandler(async (req, res) => {
  const result = await paymentService.pay({ ...req.body, userId: req.user.id });
  return ApiResponse.success(
    res,
    {
      payment: toPaymentDto(result.payment),
      tickets: mapList(result.tickets, toTicketDto),
    },
    "Odeme basarili.",
  );
});
const findAll = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    mapList(await paymentService.findAll(), toPaymentDto),
  ),
);
const refund = asyncHandler(async (req, res) =>
  ApiResponse.success(
    res,
    toReservationDto(
      await paymentService.refund({
        reservationId: req.params.reservationId,
        adminId: req.user.id,
      }),
    ),
    "Odeme iade edildi.",
  ),
);

module.exports = { pay, findAll, refund };
