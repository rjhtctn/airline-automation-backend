const {
  toAuthSessionDto,
  toFlightDto,
  toPaymentDto,
  toTicketDto,
  toUserDto,
} = require("../dtos");

describe("response DTOs", () => {
  test("user dto never exposes passwordHash", () => {
    const dto = toUserDto({
      id: 1,
      firstName: "Admin",
      lastName: "User",
      email: "admin@airline.com",
      passwordHash: "secret-hash",
      role: "ADMIN",
      isActive: true,
      emailVerifiedAt: null,
    });

    expect(dto).not.toHaveProperty("passwordHash");
    expect(dto).not.toHaveProperty("emailVerifiedAt");
    expect(dto.emailVerified).toBe(false);
    expect(dto.fullName).toBe("Admin User");
  });

  test("auth session dto exposes token fields and public user fields only", () => {
    const dto = toAuthSessionDto({
      user: {
        id: 2,
        firstName: "Test",
        lastName: "Passenger",
        email: "passenger@airline.com",
        passwordHash: "secret-hash",
        role: "PASSENGER",
      },
      accessToken: "ACCESS_TOKEN",
      refreshToken: "REFRESH_TOKEN",
    });

    expect(dto).toEqual({
      userId: 2,
      fullName: "Test Passenger",
      email: "passenger@airline.com",
      role: "PASSENGER",
      accessToken: "ACCESS_TOKEN",
      refreshToken: "REFRESH_TOKEN",
    });
  });

  test("date and decimal-like values are normalized", () => {
    const amount = { toNumber: () => 1250.75 };
    const dto = toPaymentDto({
      id: 1,
      reservationId: 2,
      amount,
      paymentMethod: "CREDIT_CARD",
      status: "SUCCESSFUL",
      transactionNumber: "TXN-1",
      paymentDate: new Date("2026-07-15T10:00:00.000Z"),
    });

    expect(dto.amount).toBe(1250.75);
    expect(dto.paymentDate).toBe("2026-07-15T10:00:00.000Z");
  });

  test("flight and ticket dto normalize nested money/date fields", () => {
    const flight = toFlightDto({
      id: 1,
      flightNumber: "TK1001",
      departureTime: new Date("2026-07-15T09:00:00.000Z"),
      arrivalTime: new Date("2026-07-15T10:00:00.000Z"),
      basePrice: { toNumber: () => 2200 },
      status: "SCHEDULED",
    });
    const ticket = toTicketDto({
      id: 3,
      ticketNumber: "TCK-1",
      price: { toNumber: () => 2200 },
      isCheckedIn: false,
      flight,
    });

    expect(flight.basePrice).toBe(2200);
    expect(flight.departureTime).toBe("2026-07-15T09:00:00.000Z");
    expect(ticket.price).toBe(2200);
  });
});
