const mockPrisma = {
  reservation: {
    findUnique: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.mock("../config/prisma", () => mockPrisma);
jest.mock("../config/logger", () => ({
  warn: jest.fn(),
  info: jest.fn(),
  error: jest.fn(),
}));

const processReservationExpire = require("../jobs/reservationExpire.job");

describe("reservation expire worker", () => {
  const RESERVATION_ID = "11111111-1111-4111-8111-111111111111";
  const USER_ID = "22222222-2222-4222-8222-222222222222";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("expires pending reservation and creates RESERVATION_EXPIRED notification", async () => {
    mockPrisma.reservation.findUnique.mockResolvedValue({
      id: RESERVATION_ID,
      userId: USER_ID,
      reservationCode: "RSV-123",
      status: "PENDING",
    });
    const tx = {
      reservation: {
        update: jest.fn().mockResolvedValue({
          id: RESERVATION_ID,
          status: "EXPIRED",
        }),
      },
      notification: {
        create: jest.fn(),
      },
    };
    mockPrisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await processReservationExpire({
      data: { reservationId: RESERVATION_ID },
    });

    expect(result).toEqual({ expired: true, reservationId: RESERVATION_ID });
    expect(tx.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "RESERVATION_EXPIRED" }),
    });
  });
});
