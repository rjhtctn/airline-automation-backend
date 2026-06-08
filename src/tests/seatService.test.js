const mockRedis = {
  scan: jest.fn(),
  keys: jest.fn(),
};

jest.mock("../config/redis", () => mockRedis);
jest.mock("../repositories/seat.repository", () => ({}));

const seatService = require("../services/seat.service");

describe("seat service lock listing", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("lists locked seats with scan instead of keys", async () => {
    const flightId = "11111111-1111-4111-8111-111111111111";
    const firstSeatId = "22222222-2222-4222-8222-222222222222";
    const secondSeatId = "33333333-3333-4333-8333-333333333333";
    mockRedis.scan
      .mockResolvedValueOnce(["8", [`seat-lock:${flightId}:${firstSeatId}`]])
      .mockResolvedValueOnce(["0", [`seat-lock:${flightId}:${secondSeatId}`]]);

    const result = await seatService.getLockedSeatIds(flightId);

    expect(result).toEqual([firstSeatId, secondSeatId]);
    expect(mockRedis.scan).toHaveBeenCalledTimes(2);
    expect(mockRedis.keys).not.toHaveBeenCalled();
  });
});
