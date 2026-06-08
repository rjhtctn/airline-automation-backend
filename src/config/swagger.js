const swaggerJsdoc = require("swagger-jsdoc");

const okResponse = {
  200: {
    description: "Successful response",
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/SuccessResponse" },
      },
    },
  },
  400: {
    description: "Validation or business rule error",
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ErrorResponse" },
      },
    },
  },
};

const jsonBody = (example) => ({
  required: true,
  content: {
    "application/json": {
      schema: { type: "object" },
      example,
    },
  },
});

const endpoint = ({ tag, summary, auth = false, body }) => ({
  tags: [tag],
  summary,
  security: auth ? [{ bearerAuth: [] }] : [],
  requestBody: body ? jsonBody(body) : undefined,
  responses: okResponse,
});

const exampleIds = {
  departureAirportId: "11111111-1111-4111-8111-111111111111",
  arrivalAirportId: "22222222-2222-4222-8222-222222222222",
  aircraftId: "33333333-3333-4333-8333-333333333333",
  flightId: "44444444-4444-4444-8444-444444444444",
  reservationId: "55555555-5555-4555-8555-555555555555",
  ticketId: "66666666-6666-4666-8666-666666666666",
  seatId: "77777777-7777-4777-8777-777777777777",
};

const stringPathParams = new Set(["reservationCode", "ticketNumber"]);

const toPathParameter = (name) => ({
  name,
  in: "path",
  required: true,
  schema: stringPathParams.has(name)
    ? { type: "string" }
    : { type: "string", format: "uuid" },
});

const attachPathParameters = (items) => {
  Object.entries(items).forEach(([path, pathItem]) => {
    const names = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    if (names.length) {
      pathItem.parameters = names.map(toPathParameter);
    }
  });
};

const paths = {
  "/api/auth/register": {
    post: endpoint({
      tag: "Auth",
      summary: "Register passenger and send email verification OTP. Public.",
      body: {
        firstName: "Rojhat",
        lastName: "Cetin",
        email: "rojhat@example.com",
        password: "123456",
        phoneNumber: "05555555555",
      },
    }),
  },
  "/api/auth/login": {
    post: endpoint({
      tag: "Auth",
      summary: "Login. Requires verified email. Public.",
      body: { email: "passenger@airline.com", password: "Passenger123" },
    }),
  },
  "/api/auth/verify-email": {
    post: endpoint({
      tag: "Auth",
      summary: "Verify email address with OTP and send welcome email. Public.",
      body: { email: "passenger@airline.com", otp: "123456" },
    }),
  },
  "/api/auth/resend-verification-email": {
    post: endpoint({
      tag: "Auth",
      summary: "Resend email verification message. Public.",
      body: { email: "passenger@airline.com" },
    }),
  },
  "/api/auth/forgot-password": {
    post: endpoint({
      tag: "Auth",
      summary: "Send password reset message. Public.",
      body: { email: "passenger@airline.com" },
    }),
  },
  "/api/auth/reset-password": {
    post: endpoint({
      tag: "Auth",
      summary:
        "Reset password with OTP and send password changed email. Public.",
      body: {
        email: "passenger@airline.com",
        otp: "654321",
        newPassword: "NewPass123",
      },
    }),
  },
  "/api/auth/refresh-token": {
    post: endpoint({
      tag: "Auth",
      summary:
        "Refresh token. Requires expired access token in Authorization header. Reused refresh token revokes all user sessions.",
      auth: true,
      body: { refreshToken: "REFRESH_TOKEN" },
    }),
  },
  "/api/auth/logout": {
    post: endpoint({
      tag: "Auth",
      summary: "Logout and blacklist access token. Auth required.",
      auth: true,
      body: { refreshToken: "REFRESH_TOKEN" },
    }),
  },
  "/api/users/profile": {
    get: endpoint({
      tag: "Users",
      summary: "Get current user profile. Auth required.",
      auth: true,
    }),
    put: endpoint({
      tag: "Users",
      summary: "Update current user profile. Auth required.",
      auth: true,
      body: {
        firstName: "Rojhat",
        passengerProfile: { nationality: "Turkiye" },
      },
    }),
  },
  "/api/users": {
    get: endpoint({
      tag: "Users",
      summary: "List users. ADMIN required.",
      auth: true,
    }),
  },
  "/api/users/admins": {
    post: endpoint({
      tag: "Users",
      summary: "Create a new admin user. ADMIN required.",
      auth: true,
      body: {
        firstName: "New",
        lastName: "Admin",
        email: "new.admin@example.com",
        password: "Admin123",
        phoneNumber: "05555555555",
      },
    }),
  },
  "/api/users/{id}/status": {
    patch: endpoint({
      tag: "Users",
      summary: "Activate or deactivate user. ADMIN required.",
      auth: true,
      body: { isActive: false },
    }),
  },
  "/api/airports": {
    get: endpoint({
      tag: "Airports",
      summary: "List active airports. Public.",
    }),
    post: endpoint({
      tag: "Airports",
      summary: "Create airport. ADMIN required.",
      auth: true,
      body: {
        airportName: "Istanbul Havalimani",
        airportCode: "IST",
        city: "Istanbul",
        country: "Turkiye",
      },
    }),
  },
  "/api/airports/{id}": {
    get: endpoint({ tag: "Airports", summary: "Get airport by id. Public." }),
    put: endpoint({
      tag: "Airports",
      summary: "Update airport. ADMIN required.",
      auth: true,
      body: { city: "Istanbul" },
    }),
    delete: endpoint({
      tag: "Airports",
      summary: "Soft delete airport. ADMIN required.",
      auth: true,
    }),
  },
  "/api/aircrafts": {
    get: endpoint({ tag: "Aircrafts", summary: "List aircrafts. Public." }),
    post: endpoint({
      tag: "Aircrafts",
      summary: "Create aircraft and seats. ADMIN required.",
      auth: true,
      body: {
        model: "Airbus A320",
        registrationNumber: "TC-AIR1",
        seatCapacity: 120,
      },
    }),
  },
  "/api/aircrafts/{id}": {
    get: endpoint({ tag: "Aircrafts", summary: "Get aircraft by id. Public." }),
    put: endpoint({
      tag: "Aircrafts",
      summary: "Update aircraft. ADMIN required.",
      auth: true,
      body: { model: "Boeing 737" },
    }),
    delete: endpoint({
      tag: "Aircrafts",
      summary: "Soft delete aircraft. ADMIN required.",
      auth: true,
    }),
  },
  "/api/seats/aircraft/{aircraftId}": {
    get: endpoint({
      tag: "Seats",
      summary: "List physical seats for an aircraft. Public.",
    }),
  },
  "/api/seats/available/{flightId}": {
    get: endpoint({
      tag: "Seats",
      summary: "List flight-specific seat status. Public.",
    }),
  },
  "/api/seats/lock": {
    post: endpoint({
      tag: "Seats",
      summary: "Temporarily lock a seat for a flight. Auth required.",
      auth: true,
      body: { flightId: exampleIds.flightId, seatId: exampleIds.seatId },
    }),
  },
  "/api/seats/unlock": {
    post: endpoint({
      tag: "Seats",
      summary: "Release a temporary seat lock. Auth required.",
      auth: true,
      body: { flightId: exampleIds.flightId, seatId: exampleIds.seatId },
    }),
  },
  "/api/flights": {
    get: endpoint({ tag: "Flights", summary: "List flights. Public." }),
    post: endpoint({
      tag: "Flights",
      summary: "Create flight. ADMIN required.",
      auth: true,
      body: {
        flightNumber: "TK1001",
        departureAirportId: exampleIds.departureAirportId,
        arrivalAirportId: exampleIds.arrivalAirportId,
        aircraftId: exampleIds.aircraftId,
        departureTime: "2026-07-15T09:00:00.000Z",
        arrivalTime: "2026-07-15T10:00:00.000Z",
        basePrice: 2200,
        gate: "A1",
      },
    }),
  },
  "/api/flights/search": {
    post: endpoint({
      tag: "Flights",
      summary: "Search flights. Public.",
      body: {
        departureAirportId: exampleIds.departureAirportId,
        arrivalAirportId: exampleIds.arrivalAirportId,
        departureDate: "2026-07-15",
      },
    }),
  },
  "/api/flights/{id}": {
    get: endpoint({ tag: "Flights", summary: "Get flight detail. Public." }),
    put: endpoint({
      tag: "Flights",
      summary: "Update flight. ADMIN required.",
      auth: true,
      body: { gate: "B2" },
    }),
    delete: endpoint({
      tag: "Flights",
      summary: "Delete flight. ADMIN required.",
      auth: true,
    }),
  },
  "/api/flights/{id}/status": {
    patch: endpoint({
      tag: "Flights",
      summary: "Update flight status. ADMIN required.",
      auth: true,
      body: { status: "DELAYED" },
    }),
  },
  "/api/reservations": {
    post: endpoint({
      tag: "Reservations",
      summary: "Create reservation. Auth required.",
      auth: true,
      body: {
        flightId: exampleIds.flightId,
        passengers: [
          { firstName: "Test", lastName: "Passenger", gender: "MALE" },
        ],
      },
    }),
    get: endpoint({
      tag: "Reservations",
      summary: "List all reservations. ADMIN required.",
      auth: true,
    }),
  },
  "/api/reservations/my": {
    get: endpoint({
      tag: "Reservations",
      summary: "List current user's reservations. Auth required.",
      auth: true,
    }),
  },
  "/api/reservations/code/{reservationCode}": {
    get: endpoint({
      tag: "Reservations",
      summary: "Get reservation by code. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/reservations/{id}": {
    get: endpoint({
      tag: "Reservations",
      summary: "Get reservation by id. Owner or ADMIN required.",
      auth: true,
    }),
    delete: endpoint({
      tag: "Reservations",
      summary: "Cancel reservation. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/payments/pay": {
    post: endpoint({
      tag: "Payments",
      summary: "Pay pending reservation. Auth required.",
      auth: true,
      body: {
        reservationId: exampleIds.reservationId,
        paymentMethod: "CREDIT_CARD",
        cardNumber: "4242424242424242",
        expiryDate: "12/2028",
        cvv: "123",
        cardHolderName: "Rojhat Cetin",
      },
    }),
  },
  "/api/payments": {
    get: endpoint({
      tag: "Payments",
      summary: "List payments. ADMIN required.",
      auth: true,
    }),
  },
  "/api/payments/refund/{reservationId}": {
    post: endpoint({
      tag: "Payments",
      summary: "Refund payment. ADMIN required.",
      auth: true,
    }),
  },
  "/api/tickets/my": {
    get: endpoint({
      tag: "Tickets",
      summary: "List current user's tickets. Auth required.",
      auth: true,
    }),
  },
  "/api/tickets": {
    get: endpoint({
      tag: "Tickets",
      summary: "List tickets. ADMIN required.",
      auth: true,
    }),
  },
  "/api/tickets/{ticketNumber}": {
    get: endpoint({
      tag: "Tickets",
      summary: "Get ticket by ticket number. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/tickets/{id}": {
    delete: endpoint({
      tag: "Tickets",
      summary: "Cancel ticket. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/checkins": {
    post: endpoint({
      tag: "CheckIns",
      summary: "Create check-in. Auth required.",
      auth: true,
      body: { ticketId: exampleIds.ticketId, seatId: exampleIds.seatId },
    }),
  },
  "/api/checkins/boarding-pass/{ticketId}": {
    get: endpoint({
      tag: "CheckIns",
      summary: "Get boarding pass. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/checkins/{ticketId}": {
    delete: endpoint({
      tag: "CheckIns",
      summary: "Cancel check-in. Owner or ADMIN required.",
      auth: true,
    }),
  },
  "/api/notifications/my": {
    get: endpoint({
      tag: "Notifications",
      summary: "List current user's notifications. Auth required.",
      auth: true,
    }),
  },
  "/api/notifications/{id}/read": {
    patch: endpoint({
      tag: "Notifications",
      summary: "Mark notification as read. Owner required.",
      auth: true,
    }),
  },
  "/api/reports/dashboard": {
    get: endpoint({
      tag: "Reports",
      summary: "Dashboard report. ADMIN required.",
      auth: true,
    }),
  },
  "/api/reports/sales": {
    get: endpoint({
      tag: "Reports",
      summary: "Sales report. ADMIN required.",
      auth: true,
    }),
  },
  "/api/reports/flight-occupancy": {
    get: endpoint({
      tag: "Reports",
      summary: "Flight occupancy report. ADMIN required.",
      auth: true,
    }),
  },
  "/api/audit-logs": {
    get: endpoint({
      tag: "AuditLogs",
      summary: "List audit logs. ADMIN required.",
      auth: true,
    }),
  },
};

attachPathParameters(paths);

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Airline Automation API",
      version: "1.0.0",
      description:
        "Node.js, Express, Prisma, MySQL, Redis and BullMQ airline automation backend.",
    },
    servers: [{ url: "http://localhost:3000", description: "Local API" }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string", example: "Islem basarili." },
            data: { type: "object" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Hata mesaji" },
            errors: { type: "array", items: { type: "object" } },
          },
        },
      },
    },
    tags: [
      { name: "Auth" },
      { name: "Users" },
      { name: "Airports" },
      { name: "Aircrafts" },
      { name: "Seats" },
      { name: "Flights" },
      { name: "Reservations" },
      { name: "Payments" },
      { name: "Tickets" },
      { name: "CheckIns" },
      { name: "Notifications" },
      { name: "Reports" },
      { name: "AuditLogs" },
    ],
  },
  apis: [],
});

module.exports = swaggerSpec;
