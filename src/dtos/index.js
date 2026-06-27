const { toIsoDate, toNumber, pickDefined, mapList } = require("./helpers");

const toPassengerProfileDto = (profile) => {
  if (!profile) return null;
  return pickDefined({
    id: profile.id,
    nationalId: profile.nationalId,
    dateOfBirth: toIsoDate(profile.dateOfBirth),
    gender: profile.gender,
    nationality: profile.nationality,
  });
};

const toUserDto = (user) => {
  if (!user) return null;
  return pickDefined({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName:
      user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : undefined,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    isActive: user.isActive,
    emailVerified: Boolean(user.emailVerifiedAt),
    createdAt: toIsoDate(user.createdAt),
    updatedAt: toIsoDate(user.updatedAt),
    passengerProfile: toPassengerProfileDto(user.passengerProfile),
  });
};

const toAuthSessionDto = (session) => {
  if (!session) return null;
  const user = session.user || session;
  return pickDefined({
    userId: user.id || session.userId,
    fullName:
      user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : session.fullName,
    email: user.email || session.email,
    role: user.role || session.role,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  });
};

const toAirportDto = (airport) => {
  if (!airport) return null;
  return pickDefined({
    id: airport.id,
    airportName: airport.airportName,
    airportCode: airport.airportCode,
    city: airport.city,
    country: airport.country,
    isActive: airport.isActive,
    createdAt: toIsoDate(airport.createdAt),
    updatedAt: toIsoDate(airport.updatedAt),
  });
};

const toSeatDto = (seat) => {
  if (!seat) return null;
  return pickDefined({
    id: seat.id,
    aircraftId: seat.aircraftId,
    seatNumber: seat.seatNumber,
    seatClass: seat.seatClass,
    isActive: seat.isActive,
    status: seat.status,
  });
};

const toSeatLockDto = (lock) => {
  if (!lock) return null;
  return pickDefined({
    flightId: lock.flightId,
    seatId: lock.seatId,
    expiresInSeconds: lock.expiresInSeconds,
    unlocked: lock.unlocked,
  });
};

const toAircraftDto = (aircraft) => {
  if (!aircraft) return null;
  return pickDefined({
    id: aircraft.id,
    model: aircraft.model,
    registrationNumber: aircraft.registrationNumber,
    seatCapacity: aircraft.seatCapacity,
    isActive: aircraft.isActive,
    createdAt: toIsoDate(aircraft.createdAt),
    updatedAt: toIsoDate(aircraft.updatedAt),
    seats: aircraft.seats ? mapList(aircraft.seats, toSeatDto) : undefined,
  });
};

const toFlightDto = (flight) => {
  if (!flight) return null;
  return pickDefined({
    id: flight.id,
    flightNumber: flight.flightNumber,
    departureAirportId: flight.departureAirportId,
    arrivalAirportId: flight.arrivalAirportId,
    aircraftId: flight.aircraftId,
    departureAirport: toAirportDto(flight.departureAirport),
    arrivalAirport: toAirportDto(flight.arrivalAirport),
    aircraft: flight.aircraft
      ? pickDefined({
          id: flight.aircraft.id,
          model: flight.aircraft.model,
          registrationNumber: flight.aircraft.registrationNumber,
          seatCapacity: flight.aircraft.seatCapacity,
        })
      : undefined,
    availableSeatCount:
      flight.aircraft && flight._count
        ? flight.aircraft.seatCapacity - (flight._count.tickets || 0)
        : undefined,
    departureTime: toIsoDate(flight.departureTime),
    arrivalTime: toIsoDate(flight.arrivalTime),
    basePrice: toNumber(flight.basePrice),
    gate: flight.gate,
    status: flight.status,
    createdAt: toIsoDate(flight.createdAt),
    updatedAt: toIsoDate(flight.updatedAt),
  });
};

const toReservationPassengerDto = (passenger) => {
  if (!passenger) return null;
  return pickDefined({
    id: passenger.id,
    firstName: passenger.firstName,
    lastName: passenger.lastName,
    nationalId: passenger.nationalId,
    dateOfBirth: toIsoDate(passenger.dateOfBirth),
    gender: passenger.gender,
    seatClass: passenger.seatClass,
  });
};

const toPaymentDto = (payment) => {
  if (!payment) return null;
  return pickDefined({
    id: payment.id,
    reservationId: payment.reservationId,
    amount: toNumber(payment.amount),
    paymentMethod: payment.paymentMethod,
    status: payment.status,
    transactionNumber: payment.transactionNumber,
    paymentDate: toIsoDate(payment.paymentDate),
    reservation: payment.reservation
      ? pickDefined({
          id: payment.reservation.id,
          reservationCode: payment.reservation.reservationCode,
          status: payment.reservation.status,
          user: toUserDto(payment.reservation.user),
        })
      : undefined,
  });
};

const toTicketDto = (ticket) => {
  if (!ticket) return null;
  return pickDefined({
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    userId: ticket.userId,
    flightId: ticket.flightId,
    reservationId: ticket.reservationId,
    seatId: ticket.seatId,
    passengerFirstName: ticket.passengerFirstName,
    passengerLastName: ticket.passengerLastName,
    price: toNumber(ticket.price),
    seatClass: ticket.seatClass,
    status: ticket.status,
    isCheckedIn: ticket.isCheckedIn,
    createdAt: toIsoDate(ticket.createdAt),
    updatedAt: toIsoDate(ticket.updatedAt),
    flight: toFlightDto(ticket.flight),
    user: ticket.user ? toUserDto(ticket.user) : undefined,
    reservation: ticket.reservation
      ? pickDefined({
          id: ticket.reservation.id,
          reservationCode: ticket.reservation.reservationCode,
          status: ticket.reservation.status,
        })
      : undefined,
    seat: toSeatDto(ticket.seat),
    checkIn: ticket.checkIn
      ? pickDefined({
          id: ticket.checkIn.id,
          boardingPassNumber: ticket.checkIn.boardingPassNumber,
          checkInDate: toIsoDate(ticket.checkIn.checkInDate),
        })
      : undefined,
  });
};

const toReservationDto = (reservation) => {
  if (!reservation) return null;
  return pickDefined({
    id: reservation.id,
    reservationCode: reservation.reservationCode,
    userId: reservation.userId,
    flightId: reservation.flightId,
    reservationDate: toIsoDate(reservation.reservationDate),
    expireDate: toIsoDate(reservation.expireDate),
    status: reservation.status,
    seatClass: reservation.seatClass,
    createdAt: toIsoDate(reservation.createdAt),
    updatedAt: toIsoDate(reservation.updatedAt),
    user: toUserDto(reservation.user),
    flight: toFlightDto(reservation.flight),
    passengers: reservation.passengers
      ? mapList(reservation.passengers, toReservationPassengerDto)
      : undefined,
    tickets: reservation.tickets
      ? mapList(reservation.tickets, toTicketDto)
      : undefined,
    payments: reservation.payments
      ? mapList(reservation.payments, toPaymentDto)
      : undefined,
  });
};

const toCheckInDto = (checkIn) => {
  if (!checkIn) return null;
  return pickDefined({
    id: checkIn.id,
    ticketId: checkIn.ticketId,
    flightId: checkIn.flightId,
    seatId: checkIn.seatId,
    checkInDate: toIsoDate(checkIn.checkInDate),
    boardingPassNumber: checkIn.boardingPassNumber,
    ticket: checkIn.ticket
      ? pickDefined({
          id: checkIn.ticket.id,
          ticketNumber: checkIn.ticket.ticketNumber,
          passengerFirstName: checkIn.ticket.passengerFirstName,
          passengerLastName: checkIn.ticket.passengerLastName,
          status: checkIn.ticket.status,
        })
      : undefined,
    flight: toFlightDto(checkIn.flight),
    seat: toSeatDto(checkIn.seat),
  });
};

const toNotificationDto = (notification) => {
  if (!notification) return null;
  return pickDefined({
    id: notification.id,
    userId: notification.userId,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    isRead: notification.isRead,
    createdAt: toIsoDate(notification.createdAt),
  });
};

const toAuditLogDto = (auditLog) => {
  if (!auditLog) return null;
  return pickDefined({
    id: auditLog.id,
    adminId: auditLog.adminId,
    action: auditLog.action,
    entityName: auditLog.entityName,
    entityId: auditLog.entityId,
    oldValue: auditLog.oldValue,
    newValue: auditLog.newValue,
    createdAt: toIsoDate(auditLog.createdAt),
    admin: toUserDto(auditLog.admin),
  });
};

const toDashboardReportDto = (report) => report;

const toSalesReportDto = (report) => {
  if (!report) return null;
  return {
    ...report,
    totalRevenue: toNumber(report.totalRevenue),
    totalRefund: toNumber(report.totalRefund),
    netRevenue: toNumber(report.netRevenue),
    payments: mapList(report.payments, toPaymentDto),
  };
};

const toFlightOccupancyReportDto = (items) =>
  mapList(items, (item) => ({
    ...item,
    departureTime: toIsoDate(item.departureTime),
  }));

module.exports = {
  toIsoDate,
  toNumber,
  pickDefined,
  mapList,
  toUserDto,
  toAuthSessionDto,
  toAirportDto,
  toAircraftDto,
  toSeatDto,
  toSeatLockDto,
  toFlightDto,
  toReservationDto,
  toPaymentDto,
  toTicketDto,
  toCheckInDto,
  toNotificationDto,
  toAuditLogDto,
  toDashboardReportDto,
  toSalesReportDto,
  toFlightOccupancyReportDto,
};
