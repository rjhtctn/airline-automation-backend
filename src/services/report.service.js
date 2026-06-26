const prisma = require("../config/prisma");

const dashboard = async () => {
  const [
    totalUsers,
    totalFlights,
    activeFlights,
    cancelledFlights,
    totalReservations,
    totalTickets,
    totalSales,
    todaySales,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.flight.count(),
    prisma.flight.count({
      where: { status: { in: ["SCHEDULED", "DELAYED"] } },
    }),
    prisma.flight.count({ where: { status: "CANCELLED" } }),
    prisma.reservation.count(),
    prisma.ticket.count(),
    prisma.payment.aggregate({
      where: { status: "SUCCESSFUL" },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: {
        status: "SUCCESSFUL",
        paymentDate: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalUsers,
    totalFlights,
    activeFlights,
    cancelledFlights,
    totalReservations,
    totalTickets,
    totalSalesAmount: Number(totalSales._sum.amount || 0),
    todaySalesAmount: Number(todaySales._sum.amount || 0),
  };
};

const sales = async ({ startDate, endDate }) => {
  const where = {};
  if (startDate || endDate) {
    where.paymentDate = {};
    if (startDate) where.paymentDate.gte = new Date(startDate);
    if (endDate) where.paymentDate.lte = new Date(endDate);
  }

  const payments = await prisma.payment.findMany({
    where,
    orderBy: { paymentDate: "desc" },
    include: {
      reservation: {
        include: { user: true },
      },
    },
  });
  const successful = payments.filter(
    (payment) => payment.status === "SUCCESSFUL",
  );
  const refunded = payments.filter((payment) => payment.status === "REFUNDED");
  const totalRevenue = successful.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );
  const totalRefund = refunded.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );

  return {
    successfulPaymentCount: successful.length,
    refundedPaymentCount: refunded.length,
    totalRevenue,
    totalRefund,
    netRevenue: totalRevenue - totalRefund,
    payments,
  };
};

const flightOccupancy = async ({ startDate, endDate }) => {
  const where = {};
  if (startDate || endDate) {
    where.departureTime = {};
    if (startDate) where.departureTime.gte = new Date(startDate);
    if (endDate) where.departureTime.lte = new Date(endDate);
  }

  const flights = await prisma.flight.findMany({
    where,
    include: {
      departureAirport: true,
      arrivalAirport: true,
      aircraft: true,
      tickets: true,
    },
    orderBy: { departureTime: "asc" },
  });

  return flights.map((flight) => {
    const soldTicketCount = flight.tickets.filter((ticket) =>
      ["ACTIVE", "USED"].includes(ticket.status),
    ).length;
    return {
      flightId: flight.id,
      flightNumber: flight.flightNumber,
      departureCity: flight.departureAirport.city,
      arrivalCity: flight.arrivalAirport.city,
      departureTime: flight.departureTime,
      aircraftModel: flight.aircraft.model,
      seatCapacity: flight.aircraft.seatCapacity,
      soldTicketCount,
      occupancyRate: flight.aircraft.seatCapacity
        ? Number(
            ((soldTicketCount / flight.aircraft.seatCapacity) * 100).toFixed(2),
          )
        : 0,
    };
  });
};

module.exports = {
  dashboard,
  sales,
  flightOccupancy,
};
