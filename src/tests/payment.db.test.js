require("dotenv").config();

const prisma = require("../config/prisma");
const paymentService = require("../services/payment.service");

const suffix = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const uniqueToken = () => Math.random().toString(36).slice(2, 10).toUpperCase();

const futureDate = (hours = 48) =>
  new Date(Date.now() + hours * 60 * 60 * 1000);

const databaseName = () => {
  try {
    const url = new URL(process.env.DATABASE_URL);
    return url.pathname.replace(/^\//, "").split("?")[0];
  } catch (error) {
    return "";
  }
};

const ensureTestDatabase = () => {
  const dbName = databaseName();
  if (!dbName.includes("_test")) {
    throw new Error(
      `DB integration tests require a test database. Current database is "${dbName || "unknown"}"; expected a name containing "_test".`,
    );
  }
};

const cleanupDatabase = async () => {
  await prisma.checkIn.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.reservationPassenger.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.aircraft.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.passengerProfile.deleteMany();
  await prisma.user.deleteMany();
};

const createUser = (role = "PASSENGER") =>
  prisma.user.create({
    data: {
      firstName: role === "ADMIN" ? "Admin" : "Test",
      lastName: "User",
      email: `${role.toLowerCase()}-${suffix()}@example.com`,
      passwordHash: "HASH",
      emailVerifiedAt: new Date(),
      role,
    },
  });

const createFlightFixture = async ({
  flightNumber,
  departureOffsetHours = 48,
} = {}) => {
  const unique = suffix();
  const token = uniqueToken();
  const departureAirport = await prisma.airport.create({
    data: {
      airportName: `Departure ${unique}`,
      airportCode: `D${token.slice(0, 2)}`,
      city: "Istanbul",
      country: "Turkiye",
    },
  });
  const arrivalAirport = await prisma.airport.create({
    data: {
      airportName: `Arrival ${unique}`,
      airportCode: `A${token.slice(0, 2)}`,
      city: "Ankara",
      country: "Turkiye",
    },
  });
  const aircraft = await prisma.aircraft.create({
    data: {
      model: "Test Aircraft",
      registrationNumber: `TC-${token.slice(0, 6)}`,
      seatCapacity: 3,
      seats: {
        create: [
          { seatNumber: "1A", seatClass: "ECONOMY" },
          { seatNumber: "1B", seatClass: "ECONOMY" },
          { seatNumber: "1C", seatClass: "ECONOMY" },
        ],
      },
    },
    include: { seats: true },
  });
  const departureTime = futureDate(departureOffsetHours);
  const flight = await prisma.flight.create({
    data: {
      flightNumber: flightNumber || `TST-${token}`,
      departureAirportId: departureAirport.id,
      arrivalAirportId: arrivalAirport.id,
      aircraftId: aircraft.id,
      departureTime,
      arrivalTime: new Date(departureTime.getTime() + 2 * 60 * 60 * 1000),
      basePrice: "1250.00",
      status: "SCHEDULED",
    },
  });

  return { departureAirport, arrivalAirport, aircraft, flight };
};

const createReservation = ({ userId, flightId, passengers }) =>
  prisma.reservation.create({
    data: {
      reservationCode: `RSV-${suffix().toUpperCase()}`,
      userId,
      flightId,
      expireDate: futureDate(1),
      passengers: { create: passengers },
    },
    include: { passengers: true },
  });

describe("payment db integration", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await cleanupDatabase();
  });

  beforeEach(async () => {
    await cleanupDatabase();
  });

  afterEach(async () => {
    await cleanupDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test("successful payment writes payment, paid reservation, tickets, and notifications without storing card data", async () => {
    const user = await createUser("PASSENGER");
    const { flight } = await createFlightFixture();
    const reservation = await createReservation({
      userId: user.id,
      flightId: flight.id,
      passengers: [
        { firstName: "Rojhat", lastName: "Cetin" },
        { firstName: "Ada", lastName: "Yilmaz" },
      ],
    });

    const result = await paymentService.pay({
      userId: user.id,
      reservationId: reservation.id,
      paymentMethod: "CREDIT_CARD",
      cardNumber: "4242424242424242",
      expiryDate: "12/2028",
      cvv: "123",
      cardHolderName: "Rojhat Cetin",
    });

    const payment = await prisma.payment.findFirst({
      where: { reservationId: reservation.id },
    });
    const updatedReservation = await prisma.reservation.findUnique({
      where: { id: reservation.id },
    });
    const tickets = await prisma.ticket.findMany({
      where: { reservationId: reservation.id },
    });
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    expect(result.payment.status).toBe("SUCCESSFUL");
    expect(payment).toEqual(
      expect.objectContaining({
        reservationId: reservation.id,
        paymentMethod: "CREDIT_CARD",
        status: "SUCCESSFUL",
      }),
    );
    expect(Number(payment.amount)).toBe(2500);
    expect(payment).not.toHaveProperty("cardNumber");
    expect(payment).not.toHaveProperty("expiryDate");
    expect(payment).not.toHaveProperty("cvv");
    expect(payment).not.toHaveProperty("cardHolderName");
    expect(updatedReservation.status).toBe("PAID");
    expect(tickets).toHaveLength(2);
    expect(result.tickets).toHaveLength(2);
    expect(notifications.map((item) => item.type)).toEqual([
      "PAYMENT_SUCCESSFUL",
      "TICKET_CREATED",
      "TICKET_CREATED",
    ]);
  });

  test("refund marks payment and active tickets as refunded, cancels reservation, and writes audit log", async () => {
    const user = await createUser("PASSENGER");
    const admin = await createUser("ADMIN");
    const { flight } = await createFlightFixture();
    const reservation = await createReservation({
      userId: user.id,
      flightId: flight.id,
      passengers: [{ firstName: "Rojhat", lastName: "Cetin" }],
    });
    await paymentService.pay({
      userId: user.id,
      reservationId: reservation.id,
      paymentMethod: "CREDIT_CARD",
    });

    const refundedReservation = await paymentService.refund({
      reservationId: reservation.id,
      adminId: admin.id,
    });

    const payment = await prisma.payment.findFirst({
      where: { reservationId: reservation.id },
    });
    const tickets = await prisma.ticket.findMany({
      where: { reservationId: reservation.id },
    });
    const auditLog = await prisma.auditLog.findFirst({
      where: {
        adminId: admin.id,
        action: "PAYMENT_REFUNDED",
        entityName: "Reservation",
        entityId: reservation.id,
      },
    });

    expect(refundedReservation.status).toBe("CANCELLED");
    expect(payment.status).toBe("REFUNDED");
    expect(tickets).toHaveLength(1);
    expect(tickets[0].status).toBe("REFUNDED");
    expect(auditLog).toEqual(
      expect.objectContaining({
        adminId: admin.id,
        action: "PAYMENT_REFUNDED",
        entityName: "Reservation",
        entityId: reservation.id,
      }),
    );
  });

  test("check-in unique constraint blocks duplicate seats inside one flight but allows the same physical seat on another flight", async () => {
    const user = await createUser("PASSENGER");
    const fixture = await createFlightFixture({ departureOffsetHours: 24 });
    const secondFlight = await prisma.flight.create({
      data: {
        flightNumber: `TST-${uniqueToken()}`,
        departureAirportId: fixture.departureAirport.id,
        arrivalAirportId: fixture.arrivalAirport.id,
        aircraftId: fixture.aircraft.id,
        departureTime: futureDate(72),
        arrivalTime: futureDate(74),
        basePrice: "1250.00",
        status: "SCHEDULED",
      },
    });
    const firstReservation = await createReservation({
      userId: user.id,
      flightId: fixture.flight.id,
      passengers: [{ firstName: "Rojhat", lastName: "Cetin" }],
    });
    const secondReservation = await createReservation({
      userId: user.id,
      flightId: secondFlight.id,
      passengers: [{ firstName: "Ada", lastName: "Yilmaz" }],
    });
    const seat = fixture.aircraft.seats[0];
    const firstTicket = await prisma.ticket.create({
      data: {
        ticketNumber: `TCK-${suffix().toUpperCase()}`,
        userId: user.id,
        flightId: fixture.flight.id,
        reservationId: firstReservation.id,
        passengerFirstName: "Rojhat",
        passengerLastName: "Cetin",
        price: "1250.00",
      },
    });
    const duplicateSeatTicket = await prisma.ticket.create({
      data: {
        ticketNumber: `TCK-${suffix().toUpperCase()}`,
        userId: user.id,
        flightId: fixture.flight.id,
        reservationId: firstReservation.id,
        passengerFirstName: "Can",
        passengerLastName: "Demir",
        price: "1250.00",
      },
    });
    const secondFlightTicket = await prisma.ticket.create({
      data: {
        ticketNumber: `TCK-${suffix().toUpperCase()}`,
        userId: user.id,
        flightId: secondFlight.id,
        reservationId: secondReservation.id,
        passengerFirstName: "Ada",
        passengerLastName: "Yilmaz",
        price: "1250.00",
      },
    });

    await prisma.checkIn.create({
      data: {
        ticketId: firstTicket.id,
        flightId: fixture.flight.id,
        seatId: seat.id,
        boardingPassNumber: `BP-${suffix().toUpperCase()}`,
      },
    });

    await expect(
      prisma.checkIn.create({
        data: {
          ticketId: duplicateSeatTicket.id,
          flightId: fixture.flight.id,
          seatId: seat.id,
          boardingPassNumber: `BP-${suffix().toUpperCase()}`,
        },
      }),
    ).rejects.toThrow();

    const secondFlightCheckIn = await prisma.checkIn.create({
      data: {
        ticketId: secondFlightTicket.id,
        flightId: secondFlight.id,
        seatId: seat.id,
        boardingPassNumber: `BP-${suffix().toUpperCase()}`,
      },
    });

    expect(secondFlightCheckIn).toEqual(
      expect.objectContaining({
        flightId: secondFlight.id,
        seatId: seat.id,
      }),
    );
  });
});
