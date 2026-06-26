const checkinRepository = require("../repositories/checkin.repository");
const ticketRepository = require("../repositories/ticket.repository");
const seatRepository = require("../repositories/seat.repository");
const notificationRepository = require("../repositories/notification.repository");
const seatService = require("./seat.service");
const { hoursBefore, isBetween } = require("../utils/dateUtils");
const generateBoardingPassNumber = require("../utils/generateBoardingPassNumber");
const ApiError = require("../utils/ApiError");

const create = async ({ userId, ticketId, seatId }) => {
  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket) throw new ApiError(404, "Bilet bulunamadi.");
  if (ticket.userId !== userId)
    throw new ApiError(
      403,
      "Sadece kendi biletiniz icin check-in yapabilirsiniz.",
    );
  if (ticket.status !== "ACTIVE")
    throw new ApiError(400, "Check-in sadece ACTIVE bilet icin yapilabilir.");
  if (ticket.flight.status === "CANCELLED")
    throw new ApiError(400, "Iptal edilmis ucusa check-in yapilamaz.");
  if (ticket.isCheckedIn)
    throw new ApiError(409, "Bu bilet icin check-in zaten yapilmis.");

  const now = new Date();
  const openAt = hoursBefore(ticket.flight.departureTime, 24);
  const closeAt = hoursBefore(ticket.flight.departureTime, 1);
  if (!isBetween(now, openAt, closeAt))
    throw new ApiError(
      400,
      "Check-in ucusa 24 saat kala acilir ve 1 saat kala kapanir.",
    );

  const seat = await seatRepository.findById(seatId);
  if (!seat || seat.aircraftId !== ticket.flight.aircraftId)
    throw new ApiError(400, "Koltuk bu ucusun ucagina ait degil.");
  if (seat.seatClass !== ticket.seatClass)
    throw new ApiError(400, "Sadece biletinizin sinifina (" + ticket.seatClass + ") uygun bir koltuk secebilirsiniz.");
  const existingSeat = await checkinRepository.findByFlightSeat(
    ticket.flightId,
    seatId,
  );
  if (existingSeat)
    throw new ApiError(409, "Ayni ucusta ayni koltuk ikinci kez kullanilamaz.");

  const checkIn = await checkinRepository.create({
    ticketId,
    flightId: ticket.flightId,
    seatId,
    boardingPassNumber: generateBoardingPassNumber(),
  });
  await seatService
    .unlock({ flightId: ticket.flightId, seatId, userId })
    .catch(() => null);
  await notificationRepository.create({
    userId,
    title: "Check-in tamamlandi",
    message: `${ticket.ticketNumber} numarali biletiniz icin check-in tamamlandi.`,
    type: "CHECKIN_COMPLETED",
  });
  return checkIn;
};

const boardingPass = async ({ ticketId, user }) => {
  const checkIn = await checkinRepository.findByTicketId(ticketId);
  if (!checkIn) throw new ApiError(404, "Boarding pass bulunamadi.");
  if (user.role !== "ADMIN" && checkIn.ticket.userId !== user.id)
    throw new ApiError(403, "Bu boarding pass goruntulenemez.");
  return checkIn;
};

const remove = async ({ ticketId, user }) => {
  const checkIn = await checkinRepository.findByTicketId(ticketId);
  if (!checkIn) throw new ApiError(404, "Check-in bulunamadi.");
  if (user.role !== "ADMIN" && checkIn.ticket.userId !== user.id)
    throw new ApiError(403, "Bu check-in iptal edilemez.");
  return checkinRepository.removeByTicketId(ticketId);
};

module.exports = {
  create,
  boardingPass,
  remove,
};
