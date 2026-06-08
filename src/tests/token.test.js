const jwt = require("jsonwebtoken");

const mockRedis = {
  set: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
  scan: jest.fn(),
};

jest.mock("../config/redis", () => mockRedis);
jest.mock("../config/env", () => ({
  jwtAccessSecret: "access-secret",
  jwtRefreshSecret: "refresh-secret",
  accessTokenExpiresIn: "15m",
  refreshTokenExpiresIn: "7d",
}));

const tokenService = require("../services/token.service");

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("token service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedis.set.mockResolvedValue("OK");
    mockRedis.del.mockResolvedValue(1);
  });

  test("stores access and refresh tokens with separate redis keys", async () => {
    const result = await tokenService.createTokenPair({
      id: USER_ID,
      email: "rojhat@example.com",
      role: "PASSENGER",
    });

    const accessPayload = jwt.decode(result.accessToken);
    const refreshPayload = jwt.decode(result.refreshToken);

    expect(accessPayload.jti).toEqual(expect.any(String));
    expect(refreshPayload.jti).toEqual(expect.any(String));
    expect(accessPayload).toEqual(
      expect.objectContaining({
        sub: USER_ID,
        typ: "access",
      }),
    );
    expect(refreshPayload).toEqual(
      expect.objectContaining({
        sub: USER_ID,
        typ: "refresh",
      }),
    );
    expect(accessPayload).not.toHaveProperty("email");
    expect(accessPayload).not.toHaveProperty("role");
    expect(refreshPayload).not.toHaveProperty("email");
    expect(refreshPayload).not.toHaveProperty("role");
    expect(mockRedis.set).toHaveBeenNthCalledWith(
      1,
      `access-token:${USER_ID}:${accessPayload.jti}`,
      result.accessToken,
      "EX",
      900,
    );
    expect(mockRedis.set).toHaveBeenNthCalledWith(
      2,
      `refresh-token:${USER_ID}:${refreshPayload.jti}`,
      result.refreshToken,
      "EX",
      604800,
    );
  });

  test("revokes all refresh tokens and registered access tokens for a user", async () => {
    const accessTokenOne = jwt.sign(
      {
        sub: USER_ID,
        jti: "access-one",
        typ: "access",
      },
      "access-secret",
      { expiresIn: "15m" },
    );
    const accessTokenTwo = jwt.sign(
      {
        sub: USER_ID,
        jti: "access-two",
        typ: "access",
      },
      "access-secret",
      { expiresIn: "15m" },
    );

    mockRedis.scan
      .mockResolvedValueOnce([
        "0",
        [
          `refresh-token:${USER_ID}:refresh-one`,
          `refresh-token:${USER_ID}:refresh-two`,
        ],
      ])
      .mockResolvedValueOnce([
        "0",
        [
          `access-token:${USER_ID}:access-one`,
          `access-token:${USER_ID}:access-two`,
        ],
      ]);
    mockRedis.get
      .mockResolvedValueOnce(accessTokenOne)
      .mockResolvedValueOnce(accessTokenTwo);

    await tokenService.revokeAllTokensForUser(USER_ID);

    expect(mockRedis.scan).toHaveBeenNthCalledWith(
      1,
      "0",
      "MATCH",
      `refresh-token:${USER_ID}:*`,
      "COUNT",
      100,
    );
    expect(mockRedis.scan).toHaveBeenNthCalledWith(
      2,
      "0",
      "MATCH",
      `access-token:${USER_ID}:*`,
      "COUNT",
      100,
    );
    expect(mockRedis.del).toHaveBeenCalledWith(
      `refresh-token:${USER_ID}:refresh-one`,
      `refresh-token:${USER_ID}:refresh-two`,
    );
    expect(mockRedis.set).toHaveBeenCalledWith(
      `blacklist:access:${accessTokenOne}`,
      "1",
      "EX",
      expect.any(Number),
    );
    expect(mockRedis.set).toHaveBeenCalledWith(
      `blacklist:access:${accessTokenTwo}`,
      "1",
      "EX",
      expect.any(Number),
    );
    expect(mockRedis.del).toHaveBeenCalledWith(
      `access-token:${USER_ID}:access-one`,
      `access-token:${USER_ID}:access-two`,
    );
  });

  test("rejects using a refresh token as an access token", async () => {
    const wrongTypeToken = jwt.sign(
      { sub: USER_ID, jti: "wrong-type", typ: "refresh" },
      "access-secret",
      { expiresIn: "15m" },
    );

    expect(() => tokenService.verifyAccessToken(wrongTypeToken)).toThrow(
      "invalid token type",
    );
  });
});
