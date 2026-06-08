const request = require("supertest");

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const PASSENGER_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const ADMIN_CREATED_ID = "44444444-4444-4444-8444-444444444444";
const RESERVATION_ID = "55555555-5555-4555-8555-555555555555";
const PAYMENT_ID = "66666666-6666-4666-8666-666666666666";
const TICKET_ID = "77777777-7777-4777-8777-777777777777";
const FLIGHT_ID = "88888888-8888-4888-8888-888888888888";

let mockAuthUser = {
  id: PASSENGER_ID,
  role: "PASSENGER",
  email: "passenger@example.com",
};

const mockAuthMiddleware = jest.fn((req, res, next) => {
  req.user = mockAuthUser;
  req.accessToken = "ACCESS_TOKEN";
  return next();
});
mockAuthMiddleware.getBearerToken = jest.fn(() => "ACCESS_TOKEN");

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  refreshToken: jest.fn(),
  verifyEmail: jest.fn(),
  resendVerificationEmail: jest.fn(),
  forgotPassword: jest.fn(),
  resetPassword: jest.fn(),
  logout: jest.fn(),
};

const mockPaymentService = {
  pay: jest.fn(),
  findAll: jest.fn(),
  refund: jest.fn(),
};

const mockUserService = {
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
  listUsers: jest.fn(),
  createAdmin: jest.fn(),
  updateStatus: jest.fn(),
};

jest.mock("../config/logger", () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

jest.mock("../config/prisma", () => ({}));
jest.mock("../config/redis", () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue("OK"),
  del: jest.fn().mockResolvedValue(1),
  scan: jest.fn().mockResolvedValue(["0", []]),
}));
jest.mock("../jobs/queues", () => ({
  reservationQueue: { add: jest.fn() },
  notificationQueue: { add: jest.fn() },
}));
jest.mock("../middlewares/auth.middleware", () => mockAuthMiddleware);
jest.mock("../services/auth.service", () => mockAuthService);
jest.mock("../services/payment.service", () => mockPaymentService);
jest.mock("../services/user.service", () => mockUserService);

const app = require("../app");

describe("http route contracts", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthUser = {
      id: PASSENGER_ID,
      role: "PASSENGER",
      email: "passenger@example.com",
    };
  });

  test("GET /health returns the standard success envelope", async () => {
    const response = await request(app).get("/health").expect(200);

    expect(response.body).toEqual({
      success: true,
      message: "Airline Automation API is running.",
      data: { uptime: expect.any(Number) },
    });
  });

  test("POST /api/auth/register returns a public user dto without tokens", async () => {
    mockAuthService.register.mockResolvedValue({
      id: USER_ID,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      passwordHash: "SHOULD_NOT_LEAK",
      role: "PASSENGER",
      isActive: true,
      emailVerifiedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        firstName: "Rojhat",
        lastName: "Cetin",
        email: "rojhat@example.com",
        password: "Passenger123",
        phoneNumber: "05555555555",
      })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "Kayit basarili. Email dogrulama mesaji gonderildi.",
    );
    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: USER_ID,
        email: "rojhat@example.com",
        emailVerified: false,
      }),
    );
    expect(response.body.data).not.toHaveProperty("passwordHash");
    expect(response.body.data).not.toHaveProperty("accessToken");
    expect(response.body.data).not.toHaveProperty("refreshToken");
  });

  test("POST /api/auth/verify-email requires a six digit otp in the body", async () => {
    const response = await request(app)
      .post("/api/auth/verify-email")
      .send({ email: "rojhat@example.com", otp: "12345" })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation hatasi.");
    expect(mockAuthService.verifyEmail).not.toHaveBeenCalled();
  });

  test("POST /api/auth/login returns auth dto in the standard envelope", async () => {
    mockAuthService.login.mockResolvedValue({
      user: {
        id: USER_ID,
        firstName: "Rojhat",
        lastName: "Cetin",
        email: "rojhat@example.com",
        role: "PASSENGER",
      },
      accessToken: "ACCESS",
      refreshToken: "REFRESH",
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "rojhat@example.com", password: "Passenger123" })
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: "Giris basarili.",
      data: {
        userId: USER_ID,
        fullName: "Rojhat Cetin",
        email: "rojhat@example.com",
        role: "PASSENGER",
        accessToken: "ACCESS",
        refreshToken: "REFRESH",
      },
    });
  });

  test("POST /api/auth/refresh-token forwards authorization access token and refresh token", async () => {
    mockAuthMiddleware.getBearerToken.mockReturnValueOnce(
      "EXPIRED_ACCESS_TOKEN",
    );
    mockAuthService.refreshToken.mockResolvedValue({
      user: {
        id: USER_ID,
        firstName: "Rojhat",
        lastName: "Cetin",
        email: "rojhat@example.com",
        role: "PASSENGER",
      },
      accessToken: "NEW_ACCESS",
      refreshToken: "NEW_REFRESH",
    });

    const response = await request(app)
      .post("/api/auth/refresh-token")
      .set("Authorization", "Bearer EXPIRED_ACCESS_TOKEN")
      .send({ refreshToken: "OLD_REFRESH" })
      .expect(200);

    expect(mockAuthService.refreshToken).toHaveBeenCalledWith({
      expiredAccessToken: "EXPIRED_ACCESS_TOKEN",
      refreshToken: "OLD_REFRESH",
    });
    expect(response.body).toEqual({
      success: true,
      message: "Token yenilendi.",
      data: {
        userId: USER_ID,
        fullName: "Rojhat Cetin",
        email: "rojhat@example.com",
        role: "PASSENGER",
        accessToken: "NEW_ACCESS",
        refreshToken: "NEW_REFRESH",
      },
    });
  });

  test("passenger users receive 403 on admin user listing route", async () => {
    const response = await request(app)
      .get("/api/users")
      .set("Authorization", "Bearer PASSENGER_TOKEN")
      .expect(403);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Bu islem icin yetkiniz yok.");
    expect(mockUserService.listUsers).not.toHaveBeenCalled();
  });

  test("admin users can create another admin user", async () => {
    mockAuthUser = {
      id: ADMIN_ID,
      role: "ADMIN",
      email: "admin@example.com",
    };
    mockUserService.createAdmin.mockResolvedValue({
      id: ADMIN_CREATED_ID,
      firstName: "New",
      lastName: "Admin",
      email: "new.admin@example.com",
      role: "ADMIN",
      isActive: true,
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await request(app)
      .post("/api/users/admins")
      .set("Authorization", "Bearer ADMIN_TOKEN")
      .send({
        firstName: "New",
        lastName: "Admin",
        email: "new.admin@example.com",
        password: "Admin123",
        phoneNumber: "05555555555",
      })
      .expect(201);

    expect(mockUserService.createAdmin).toHaveBeenCalledWith(
      {
        firstName: "New",
        lastName: "Admin",
        email: "new.admin@example.com",
        password: "Admin123",
        phoneNumber: "05555555555",
      },
      ADMIN_ID,
    );
    expect(response.body).toEqual({
      success: true,
      message: "Admin kullanici olusturuldu.",
      data: expect.objectContaining({
        id: ADMIN_CREATED_ID,
        email: "new.admin@example.com",
        role: "ADMIN",
        emailVerified: true,
      }),
    });
    expect(response.body.data).not.toHaveProperty("passwordHash");
  });

  test("POST /api/payments/pay rejects invalid luhn card numbers before service call", async () => {
    const response = await request(app)
      .post("/api/payments/pay")
      .set("Authorization", "Bearer PASSENGER_TOKEN")
      .send({
        reservationId: RESERVATION_ID,
        paymentMethod: "CREDIT_CARD",
        cardNumber: "1234 5678 9012 3456",
        expiryDate: "12/2028",
        cvv: "123",
        cardHolderName: "Rojhat Cetin",
      })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation hatasi.");
    expect(mockPaymentService.pay).not.toHaveBeenCalled();
  });

  test("POST /api/payments/pay normalizes valid card data and keeps the response envelope", async () => {
    mockPaymentService.pay.mockResolvedValue({
      payment: {
        id: PAYMENT_ID,
        reservationId: RESERVATION_ID,
        amount: 2500,
        paymentMethod: "CREDIT_CARD",
        status: "SUCCESSFUL",
        transactionNumber: "TXN-ABC123",
        paymentDate: new Date("2026-01-01T00:00:00.000Z"),
      },
      tickets: [
        {
          id: TICKET_ID,
          ticketNumber: "TCK-1",
          userId: PASSENGER_ID,
          flightId: FLIGHT_ID,
          reservationId: RESERVATION_ID,
          passengerFirstName: "Rojhat",
          passengerLastName: "Cetin",
          price: 1250,
          status: "ACTIVE",
          isCheckedIn: false,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
      ],
    });

    const response = await request(app)
      .post("/api/payments/pay")
      .set("Authorization", "Bearer PASSENGER_TOKEN")
      .send({
        reservationId: RESERVATION_ID,
        paymentMethod: "CREDIT_CARD",
        cardNumber: "4242 4242-4242 4242",
        expiryDate: "12/2028",
        cvv: "123",
        cardHolderName: "Rojhat Cetin",
      })
      .expect(200);

    expect(mockPaymentService.pay).toHaveBeenCalledWith({
      userId: PASSENGER_ID,
      reservationId: RESERVATION_ID,
      paymentMethod: "CREDIT_CARD",
      cardNumber: "4242424242424242",
      expiryDate: "12/2028",
      cvv: "123",
      cardHolderName: "Rojhat Cetin",
    });
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Odeme basarili.");
    expect(response.body.data.payment).toEqual(
      expect.objectContaining({
        id: PAYMENT_ID,
        amount: 2500,
        status: "SUCCESSFUL",
      }),
    );
    expect(response.body.data.tickets).toHaveLength(1);
  });
});
