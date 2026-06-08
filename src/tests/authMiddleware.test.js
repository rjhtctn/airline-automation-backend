const jwt = require("jsonwebtoken");

const mockRedis = {
  get: jest.fn(),
};

const mockUserRepository = {
  findById: jest.fn(),
};

jest.mock("../config/redis", () => mockRedis);
jest.mock("../config/env", () => ({
  jwtAccessSecret: "access-secret",
}));
jest.mock("../repositories/user.repository", () => mockUserRepository);

const authMiddleware = require("../middlewares/auth.middleware");

const createReq = (token) => ({
  headers: { authorization: `Bearer ${token}` },
});

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("auth middleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedis.get.mockResolvedValue(null);
  });

  test("loads current user status from database and uses current role", async () => {
    const token = jwt.sign(
      { sub: USER_ID, jti: "access-jti", typ: "access" },
      "access-secret",
      { expiresIn: "15m" },
    );
    const req = createReq(token);
    const next = jest.fn();
    mockUserRepository.findById.mockResolvedValue({
      id: USER_ID,
      email: "admin@example.com",
      role: "ADMIN",
      isActive: true,
    });

    await authMiddleware(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: USER_ID,
      email: "admin@example.com",
      role: "ADMIN",
    });
    expect(req.accessToken).toBe(token);
  });

  test("rejects inactive users even when token is valid", async () => {
    const token = jwt.sign(
      { sub: USER_ID, jti: "access-jti", typ: "access" },
      "access-secret",
      { expiresIn: "15m" },
    );
    const next = jest.fn();
    mockUserRepository.findById.mockResolvedValue({
      id: USER_ID,
      email: "passenger@example.com",
      role: "PASSENGER",
      isActive: false,
    });

    await authMiddleware(createReq(token), {}, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        message: "Kullanici pasif durumda.",
      }),
    );
  });
});
