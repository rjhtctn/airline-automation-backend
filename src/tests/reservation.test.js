const mockFlightRepository = {
  findById: jest.fn(),
};
const mockReservationRepository = {
  countActiveSeatsForFlight: jest.fn(),
  createWithPassengers: jest.fn(),
};
const mockReservationQueue = {
  add: jest.fn(),
};

jest.mock("../repositories/flight.repository", () => mockFlightRepository);
jest.mock(
  "../repositories/reservation.repository",
  () => mockReservationRepository,
);
jest.mock("../jobs/queues", () => ({ reservationQueue: mockReservationQueue }));

const reservationService = require("../services/reservation.service");

describe("reservation business rules", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects cancelled flights", async () => {
    mockFlightRepository.findById.mockResolvedValue({
      id: 1,
      status: "CANCELLED",
      aircraft: { seatCapacity: 10 },
    });

    await expect(
      reservationService.create({
        userId: 1,
        flightId: 1,
        passengers: [{ firstName: "Test", lastName: "Passenger" }],
      }),
    ).rejects.toThrow("Bu ucusa rezervasyon yapilamaz.");
  });

  test("rejects passenger count greater than available seats", async () => {
    mockFlightRepository.findById.mockResolvedValue({
      id: 1,
      status: "SCHEDULED",
      aircraft: { seatCapacity: 1 },
    });
    mockReservationRepository.countActiveSeatsForFlight.mockResolvedValue(1);

    await expect(
      reservationService.create({
        userId: 1,
        flightId: 1,
        passengers: [{ firstName: "Test", lastName: "Passenger" }],
      }),
    ).rejects.toThrow("Yolcu sayisi bos koltuk sayisindan fazla olamaz.");
  });
});
