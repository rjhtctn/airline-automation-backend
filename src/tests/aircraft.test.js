const mockAircraftRepository = {
  findById: jest.fn(),
  addSeats: jest.fn(),
  update: jest.fn(),
};

jest.mock("../repositories/aircraft.repository", () => mockAircraftRepository);
jest.mock("../services/auditLog.service", () => ({
  logAdminAction: jest.fn(),
}));

const { buildSeats, update } = require("../services/aircraft.service");

describe("aircraft seat generation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("generates numbered seats up to capacity", () => {
    const seats = buildSeats(8);
    expect(seats).toHaveLength(8);
    expect(seats[0]).toEqual({ seatNumber: "1A", seatClass: "FIRST_CLASS" });
    expect(seats[7]).toEqual({ seatNumber: "2D", seatClass: "BUSINESS" });
  });

  test("creates missing physical seats when capacity increases", async () => {
    mockAircraftRepository.findById.mockResolvedValue({
      id: 1,
      isActive: true,
      seatCapacity: 4,
      seats: [
        { seatNumber: "1A" },
        { seatNumber: "1B" },
        { seatNumber: "1C" },
        { seatNumber: "1D" },
      ],
    });
    mockAircraftRepository.update.mockResolvedValue({ id: 1, seatCapacity: 6 });

    await update(1, { seatCapacity: 6 }, 99);

    expect(mockAircraftRepository.addSeats).toHaveBeenCalledWith(1, [
      { seatNumber: "2A", seatClass: "BUSINESS" },
      { seatNumber: "2B", seatClass: "BUSINESS" },
    ]);
  });

  test("rejects unsafe capacity decreases", async () => {
    mockAircraftRepository.findById.mockResolvedValue({
      id: 1,
      isActive: true,
      seatCapacity: 6,
      seats: [],
    });

    await expect(update(1, { seatCapacity: 4 }, 99)).rejects.toThrow(
      "seatCapacity mevcut koltuk sayisinin altina dusurulemez.",
    );

    expect(mockAircraftRepository.update).not.toHaveBeenCalled();
  });
});
