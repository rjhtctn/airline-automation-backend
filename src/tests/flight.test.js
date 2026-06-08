const mockFlightRepository = {
  findAircraftOverlap: jest.fn(),
  findById: jest.fn(),
  updateStatus: jest.fn(),
  findPassengersForNotification: jest.fn(),
};

jest.mock("../repositories/flight.repository", () => mockFlightRepository);
jest.mock("../repositories/notification.repository", () => ({
  createMany: jest.fn(),
}));
jest.mock("../services/auditLog.service", () => ({
  logAdminAction: jest.fn(),
}));

const {
  validateFlightRules,
  updateStatus,
} = require("../services/flight.service");

describe("flight business rules", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFlightRepository.findAircraftOverlap.mockResolvedValue(null);
  });

  test("rejects same departure and arrival airport", async () => {
    await expect(
      validateFlightRules({
        departureAirportId: 1,
        arrivalAirportId: 1,
        aircraftId: 1,
        departureTime: new Date(Date.now() + 3 * 60 * 60 * 1000),
        arrivalTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
      }),
    ).rejects.toThrow("Kalkis ve varis havaalani ayni olamaz.");
  });

  test("rejects overlapping aircraft assignment", async () => {
    mockFlightRepository.findAircraftOverlap.mockResolvedValue({ id: 99 });
    await expect(
      validateFlightRules({
        departureAirportId: 1,
        arrivalAirportId: 2,
        aircraftId: 1,
        departureTime: new Date(Date.now() + 3 * 60 * 60 * 1000),
        arrivalTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
      }),
    ).rejects.toThrow("Ayni ucak cakisan saatlerde iki ucusa atanamaz.");
  });

  test("rejects status changes for completed flights", async () => {
    mockFlightRepository.findById.mockResolvedValue({
      id: 5,
      status: "COMPLETED",
    });

    await expect(updateStatus(5, "CANCELLED", 1)).rejects.toThrow(
      "COMPLETED ucus guncellenemez.",
    );

    expect(mockFlightRepository.updateStatus).not.toHaveBeenCalled();
  });
});
