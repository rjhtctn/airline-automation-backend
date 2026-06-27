const checkinRepository = require("../repositories/checkin.repository");
const ticketRepository = require("../repositories/ticket.repository");
const seatRepository = require("../repositories/seat.repository");
const notificationRepository = require("../repositories/notification.repository");
const seatService = require("./seat.service");
const { hoursBefore, isBetween } = require("../utils/dateUtils");
const generateBoardingPassNumber = require("../utils/generateBoardingPassNumber");
const ApiError = require("../utils/ApiError");

const prisma = require("../config/prisma");
const crypto = require("crypto");

const create = async ({ userId, ticketId, seatId, paymentMethod }) => {
  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket) throw new ApiError(404, "Bilet bulunamadi.");
  if (ticket.userId !== userId)
    throw new ApiError(403, "Sadece kendi biletiniz icin check-in yapabilirsiniz.");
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
    throw new ApiError(400, "Check-in ucusa 24 saat kala acilir ve 1 saat kala kapanir.");

  const seat = await seatRepository.findById(seatId);
  if (!seat || seat.aircraftId !== ticket.flight.aircraftId)
    throw new ApiError(400, "Koltuk bu ucusun ucagina ait degil.");
<<<<<<< HEAD
  if (seat.seatClass !== ticket.seatClass)
    throw new ApiError(400, "Sadece biletinizin sinifina (" + ticket.seatClass + ") uygun bir koltuk secebilirsiniz.");
  const existingSeat = await checkinRepository.findByFlightSeat(
    ticket.flightId,
    seatId,
  );
=======

  const existingSeat = await checkinRepository.findByFlightSeat(ticket.flightId, seatId);
>>>>>>> 8b97e9d (refactor: update database schema, repository layers, and business logic for airline automation)
  if (existingSeat)
    throw new ApiError(409, "Ayni ucusta ayni koltuk ikinci kez kullanilamaz.");

  // Upgrade logic
  let priceDifference = 0;
  let newTicketPrice = parseFloat(ticket.price);
  
  if (seat.seatClass !== ticket.seatClass) {
    const getMultiplier = (sClass) => sClass === "FIRST_CLASS" ? 4 : sClass === "BUSINESS" ? 2.5 : 1;
    const basePrice = parseFloat(ticket.flight.basePrice);
    
    const currentMultiplier = getMultiplier(ticket.seatClass);
    const newMultiplier = getMultiplier(seat.seatClass);
    
    if (newMultiplier > currentMultiplier) {
      priceDifference = (newMultiplier * basePrice) - (currentMultiplier * basePrice);
      newTicketPrice = newMultiplier * basePrice;
      
      if (!paymentMethod) {
        throw new ApiError(402, `Bu koltuk daha ust sinifta. ${priceDifference} ₺ fiyat farki odemeniz gerekiyor.`);
      }
    } else if (newMultiplier < currentMultiplier) {
      throw new ApiError(400, "Biletinizden daha dusuk sinifta bir koltuk secemezsiniz.");
    }
  }

  // Use transaction to ensure payment, check-in, and seat upgrade happen together safely
  const result = await prisma.$transaction(async (tx) => {
    // If upgrade is needed, create payment record
    if (priceDifference > 0) {
      await tx.payment.create({
        data: {
          reservationId: ticket.reservationId,
          amount: priceDifference,
          paymentMethod,
          status: "SUCCESSFUL",
          transactionNumber: crypto.randomBytes(12).toString("hex").toUpperCase(),
        }
      });
      
      // Update ticket class and price
      await tx.ticket.update({
        where: { id: ticket.id },
        data: {
          seatClass: seat.seatClass,
          price: newTicketPrice
        }
      });
    }

    const checkIn = await tx.checkIn.create({
      data: {
        ticketId,
        flightId: ticket.flightId,
        seatId,
        boardingPassNumber: generateBoardingPassNumber(),
      },
      include: {
        ticket: { include: { user: true } },
        flight: { include: { departureAirport: true, arrivalAirport: true } },
        seat: true,
      }
    });
    
    // Update ticket check-in status
    await tx.ticket.update({
      where: { id: ticket.id },
      data: { isCheckedIn: true, seatId: seat.id }
    });

    return checkIn;
  });

  await seatService.unlock({ flightId: ticket.flightId, seatId, userId }).catch(() => null);
  
  await notificationRepository.create({
    userId,
    title: "Check-in tamamlandi",
    message: `${ticket.ticketNumber} numarali biletiniz icin check-in tamamlandi.${priceDifference > 0 ? ' Sınıf yükseltme başarıyla gerçekleştirildi.' : ''}`,
    type: "CHECKIN_COMPLETED",
  });
  
  return result;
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
