const ticketRepository = require("../repositories/ticket.repository");
const notificationRepository = require("../repositories/notification.repository");
const ApiError = require("../utils/ApiError");

const findMine = (userId) => ticketRepository.findMine(userId);

const findAll = () => ticketRepository.findAll();

const findById = async (id) => {
  const ticket = await ticketRepository.findById(id);
  if (!ticket) throw new ApiError(404, "Bilet bulunamadi.");
  return ticket;
};

const findByTicketNumber = async ({ ticketNumber, user }) => {
  const ticket = await ticketRepository.findByTicketNumber(ticketNumber);
  if (!ticket) throw new ApiError(404, "Bilet bulunamadi.");
  if (user.role !== "ADMIN" && ticket.userId !== user.id)
    throw new ApiError(403, "Bu bileti goruntuleyemezsiniz.");
  return ticket;
};

const cancel = async ({ id, user }) => {
  const ticket = await ticketRepository.findById(id);
  if (!ticket) throw new ApiError(404, "Bilet bulunamadi.");
  if (user.role !== "ADMIN" && ticket.userId !== user.id)
    throw new ApiError(403, "Bu bileti iptal edemezsiniz.");
  if (ticket.status !== "ACTIVE")
    throw new ApiError(400, "ACTIVE olmayan bilet iptal edilemez.");
  if (ticket.isCheckedIn)
    throw new ApiError(400, "Check-in yapilmis bilet iptal edilemez.");

  const twoHoursBefore = new Date(
    ticket.flight.departureTime.getTime() - 2 * 60 * 60 * 1000,
  );
  if (new Date() > twoHoursBefore)
    throw new ApiError(
      400,
      "Ucusa 2 saatten az kaldigi icin bilet iptal edilemez.",
    );

  const updated = await ticketRepository.update(id, { status: "CANCELLED" });
  await notificationRepository.create({
    userId: ticket.userId,
    title: "Bilet iptal edildi",
    message: `${ticket.ticketNumber} numarali biletiniz iptal edildi.`,
    type: "TICKET_CANCELLED",
  });
  return updated;
};

module.exports = {
  findMine,
  findAll,
  findById,
  findByTicketNumber,
  cancel,
};
