const mockTx = {
  payment: {
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  reservation: {
    update: jest.fn(),
  },
  ticket: {
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  notification: {
    create: jest.fn(),
    createMany: jest.fn(),
  },
};

const mockPrisma = {
  payment: {
    create: jest.fn(),
  },
  $transaction: jest.fn(),
};

const mockPaymentRepository = {
  findSuccessfulByReservation: jest.fn(),
  findAll: jest.fn(),
};

const mockReservationRepository = {
  findById: jest.fn(),
};

const mockAuditLogService = {
  logAdminAction: jest.fn(),
};

const mockGenerateTicketNumber = jest.fn();

jest.mock("../config/prisma", () => mockPrisma);
jest.mock("../repositories/payment.repository", () => mockPaymentRepository);
jest.mock(
  "../repositories/reservation.repository",
  () => mockReservationRepository,
);
jest.mock("../services/auditLog.service", () => mockAuditLogService);
jest.mock("../utils/generateTicketNumber", () => mockGenerateTicketNumber);

const paymentService = require("../services/payment.service");

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_USER_ID = "33333333-3333-4333-8333-333333333333";
const FLIGHT_ID = "44444444-4444-4444-8444-444444444444";
const RESERVATION_ID = "55555555-5555-4555-8555-555555555555";
const PAYMENT_ID = "66666666-6666-4666-8666-666666666666";
const FIRST_TICKET_ID = "77777777-7777-4777-8777-777777777777";
const SECOND_TICKET_ID = "88888888-8888-4888-8888-888888888888";

const futureDate = () => new Date(Date.now() + 60 * 60 * 1000);
const pastDate = () => new Date(Date.now() - 60 * 1000);

const reservationFactory = (overrides = {}) => ({
  id: RESERVATION_ID,
  reservationCode: "RSV-ABC123",
  userId: USER_ID,
  flightId: FLIGHT_ID,
  status: "PENDING",
  expireDate: futureDate(),
  flight: { id: FLIGHT_ID, basePrice: 1250 },
  passengers: [
    { firstName: "Rojhat", lastName: "Cetin" },
    { firstName: "Ada", lastName: "Yilmaz" },
  ],
  ...overrides,
});

describe("payment service", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockPrisma.$transaction.mockImplementation((callback) => callback(mockTx));
  });

  describe("pay", () => {
    test("rejects payment when reservation does not exist", async () => {
      mockReservationRepository.findById.mockResolvedValue(null);

      await expect(
        paymentService.pay({
          userId: USER_ID,
          reservationId: RESERVATION_ID,
          paymentMethod: "CREDIT_CARD",
          cardNumber: "4242424242424242",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Rezervasyon bulunamadi.",
      });

      expect(
        mockPaymentRepository.findSuccessfulByReservation,
      ).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    test("rejects payment when reservation belongs to another user", async () => {
      mockReservationRepository.findById.mockResolvedValue(
        reservationFactory({ userId: OTHER_USER_ID }),
      );

      await expect(
        paymentService.pay({
          userId: USER_ID,
          reservationId: RESERVATION_ID,
          paymentMethod: "CREDIT_CARD",
          cardNumber: "4242424242424242",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "Bu rezervasyon icin odeme yapamazsiniz.",
      });

      expect(
        mockPaymentRepository.findSuccessfulByReservation,
      ).not.toHaveBeenCalled();
    });

    test("rejects payment when reservation is not pending", async () => {
      mockReservationRepository.findById.mockResolvedValue(
        reservationFactory({ status: "PAID" }),
      );

      await expect(
        paymentService.pay({
          userId: USER_ID,
          reservationId: RESERVATION_ID,
          paymentMethod: "CREDIT_CARD",
          cardNumber: "4242424242424242",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Odeme yalnizca PENDING rezervasyon icin yapilabilir.",
      });

      expect(
        mockPaymentRepository.findSuccessfulByReservation,
      ).not.toHaveBeenCalled();
    });

    test("rejects payment when reservation is expired", async () => {
      mockReservationRepository.findById.mockResolvedValue(
        reservationFactory({ expireDate: pastDate() }),
      );

      await expect(
        paymentService.pay({
          userId: USER_ID,
          reservationId: RESERVATION_ID,
          paymentMethod: "CREDIT_CARD",
          cardNumber: "4242424242424242",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Rezervasyon suresi dolmus.",
      });

      expect(
        mockPaymentRepository.findSuccessfulByReservation,
      ).not.toHaveBeenCalled();
    });

    test("rejects payment when reservation already has a successful payment", async () => {
      mockReservationRepository.findById.mockResolvedValue(
        reservationFactory(),
      );
      mockPaymentRepository.findSuccessfulByReservation.mockResolvedValue({
        id: PAYMENT_ID,
        status: "SUCCESSFUL",
      });

      await expect(
        paymentService.pay({
          userId: USER_ID,
          reservationId: RESERVATION_ID,
          paymentMethod: "CREDIT_CARD",
          cardNumber: "4242424242424242",
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        message: "Bu rezervasyon zaten odenmis.",
      });

      expect(mockPrisma.payment.create).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    test("creates successful payment, tickets, and notifications in one transaction", async () => {
      const reservation = reservationFactory();
      const payment = {
        id: PAYMENT_ID,
        reservationId: RESERVATION_ID,
        amount: 2500,
        paymentMethod: "CREDIT_CARD",
        status: "SUCCESSFUL",
      };
      const firstTicket = {
        id: FIRST_TICKET_ID,
        ticketNumber: "TCK-1",
        reservationId: RESERVATION_ID,
      };
      const secondTicket = {
        id: SECOND_TICKET_ID,
        ticketNumber: "TCK-2",
        reservationId: RESERVATION_ID,
      };

      mockReservationRepository.findById.mockResolvedValue(reservation);
      mockPaymentRepository.findSuccessfulByReservation.mockResolvedValue(null);
      mockGenerateTicketNumber
        .mockReturnValueOnce("TCK-1")
        .mockReturnValueOnce("TCK-2");
      mockTx.payment.create.mockResolvedValue(payment);
      mockTx.ticket.create
        .mockResolvedValueOnce(firstTicket)
        .mockResolvedValueOnce(secondTicket);

      const result = await paymentService.pay({
        userId: USER_ID,
        reservationId: RESERVATION_ID,
        paymentMethod: "CREDIT_CARD",
        cardNumber: "4242424242424242",
      });

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockTx.payment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          reservationId: RESERVATION_ID,
          amount: 2500,
          paymentMethod: "CREDIT_CARD",
          status: "SUCCESSFUL",
          transactionNumber: expect.stringMatching(/^TXN-[A-F0-9-]+$/),
        }),
      });
      expect(mockTx.reservation.update).toHaveBeenCalledWith({
        where: { id: RESERVATION_ID },
        data: { status: "PAID" },
      });
      expect(mockTx.ticket.create).toHaveBeenNthCalledWith(1, {
        data: {
          ticketNumber: "TCK-1",
          userId: USER_ID,
          flightId: FLIGHT_ID,
          reservationId: RESERVATION_ID,
          passengerFirstName: "Rojhat",
          passengerLastName: "Cetin",
          price: 1250,
        },
      });
      expect(mockTx.ticket.create).toHaveBeenNthCalledWith(2, {
        data: {
          ticketNumber: "TCK-2",
          userId: USER_ID,
          flightId: FLIGHT_ID,
          reservationId: RESERVATION_ID,
          passengerFirstName: "Ada",
          passengerLastName: "Yilmaz",
          price: 1250,
        },
      });
      expect(mockTx.notification.create).toHaveBeenCalledWith({
        data: {
          userId: USER_ID,
          title: "Odeme basarili",
          message:
            "RSV-ABC123 kodlu rezervasyonunuz odendi ve biletleriniz olusturuldu.",
          type: "PAYMENT_SUCCESSFUL",
        },
      });
      expect(mockTx.notification.createMany).toHaveBeenCalledWith({
        data: [
          {
            userId: USER_ID,
            title: "Bilet olusturuldu",
            message: "TCK-1 numarali biletiniz olusturuldu.",
            type: "TICKET_CREATED",
          },
          {
            userId: USER_ID,
            title: "Bilet olusturuldu",
            message: "TCK-2 numarali biletiniz olusturuldu.",
            type: "TICKET_CREATED",
          },
        ],
      });
      expect(result).toEqual({ payment, tickets: [firstTicket, secondTicket] });
    });
  });

  describe("findAll", () => {
    test("returns payments from repository", async () => {
      const payments = [
        { id: PAYMENT_ID },
        { id: "99999999-9999-4999-8999-999999999999" },
      ];
      mockPaymentRepository.findAll.mockResolvedValue(payments);

      await expect(paymentService.findAll()).resolves.toBe(payments);
      expect(mockPaymentRepository.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe("refund", () => {
    test("rejects refund when reservation does not exist", async () => {
      mockReservationRepository.findById.mockResolvedValue(null);

      await expect(
        paymentService.refund({
          reservationId: RESERVATION_ID,
          adminId: ADMIN_ID,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Rezervasyon bulunamadi.",
      });

      expect(
        mockPaymentRepository.findSuccessfulByReservation,
      ).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
      expect(mockAuditLogService.logAdminAction).not.toHaveBeenCalled();
    });

    test("rejects refund when successful payment does not exist", async () => {
      mockReservationRepository.findById.mockResolvedValue(
        reservationFactory({ status: "PAID" }),
      );
      mockPaymentRepository.findSuccessfulByReservation.mockResolvedValue(null);

      await expect(
        paymentService.refund({
          reservationId: RESERVATION_ID,
          adminId: ADMIN_ID,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Basarili odeme bulunamadi.",
      });

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
      expect(mockAuditLogService.logAdminAction).not.toHaveBeenCalled();
    });

    test("refunds payment, active tickets, reservation status, and writes audit log", async () => {
      const reservation = reservationFactory({ status: "PAID" });
      const refreshedReservation = reservationFactory({ status: "CANCELLED" });
      const successfulPayment = {
        id: PAYMENT_ID,
        reservationId: RESERVATION_ID,
        status: "SUCCESSFUL",
        amount: 2500,
      };

      mockReservationRepository.findById
        .mockResolvedValueOnce(reservation)
        .mockResolvedValueOnce(refreshedReservation);
      mockPaymentRepository.findSuccessfulByReservation.mockResolvedValue(
        successfulPayment,
      );

      const result = await paymentService.refund({
        reservationId: RESERVATION_ID,
        adminId: ADMIN_ID,
      });

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockTx.payment.updateMany).toHaveBeenCalledWith({
        where: { reservationId: RESERVATION_ID, status: "SUCCESSFUL" },
        data: { status: "REFUNDED" },
      });
      expect(mockTx.ticket.updateMany).toHaveBeenCalledWith({
        where: { reservationId: RESERVATION_ID, status: "ACTIVE" },
        data: { status: "REFUNDED" },
      });
      expect(mockTx.reservation.update).toHaveBeenCalledWith({
        where: { id: RESERVATION_ID },
        data: { status: "CANCELLED" },
      });
      expect(mockAuditLogService.logAdminAction).toHaveBeenCalledWith({
        adminId: ADMIN_ID,
        action: "PAYMENT_REFUNDED",
        entityName: "Reservation",
        entityId: RESERVATION_ID,
        oldValue: successfulPayment,
        newValue: { status: "REFUNDED" },
      });
      expect(mockReservationRepository.findById).toHaveBeenCalledTimes(2);
      expect(result).toBe(refreshedReservation);
    });
  });
});
