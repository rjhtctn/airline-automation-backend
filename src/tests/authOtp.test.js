const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  ttl: jest.fn(),
};

jest.mock("../config/redis", () => mockRedis);

const redisKeys = require("../constants/redisKeys");
const authOtpService = require("../services/authOtp.service");

describe("auth otp service", () => {
  const USER_ID = "11111111-1111-4111-8111-111111111111";
  const store = new Map();

  beforeEach(() => {
    store.clear();
    jest.clearAllMocks();
    mockRedis.get.mockImplementation((key) =>
      Promise.resolve(store.get(key) || null),
    );
    mockRedis.set.mockImplementation((key, value) => {
      store.set(key, value);
      return Promise.resolve("OK");
    });
    mockRedis.del.mockImplementation((...keys) => {
      keys.forEach((key) => store.delete(key));
      return Promise.resolve(keys.length);
    });
    mockRedis.ttl.mockResolvedValue(authOtpService.OTP_TTL_SECONDS);
  });

  test("stores email verification otp by hash and consumes it once", async () => {
    const otp = await authOtpService.createEmailVerificationOtp(USER_ID);
    const key = redisKeys.authOtp(
      authOtpService.PURPOSES.EMAIL_VERIFICATION,
      USER_ID,
    );
    const record = JSON.parse(store.get(key));

    expect(otp).toMatch(/^\d{6}$/);
    expect(Number(otp)).toBeGreaterThanOrEqual(100000);
    expect(record.hash).toBe(authOtpService.hashOtp(otp));
    expect(record.hash).not.toBe(otp);

    const userId = await authOtpService.consumeEmailVerificationOtp({
      userId: USER_ID,
      otp,
    });

    expect(userId).toBe(USER_ID);
    expect(store.get(key)).toBeUndefined();
  });

  test("new otp invalidates the previous one for the same user and purpose", async () => {
    const firstOtp = await authOtpService.createPasswordResetOtp(USER_ID);
    let secondOtp = firstOtp;
    while (secondOtp === firstOtp) {
      secondOtp = await authOtpService.createPasswordResetOtp(USER_ID);
    }

    await expect(
      authOtpService.consumePasswordResetOtp({
        userId: USER_ID,
        otp: firstOtp,
      }),
    ).rejects.toThrow("Sifre sifirlama kodu");

    const userId = await authOtpService.consumePasswordResetOtp({
      userId: USER_ID,
      otp: secondOtp,
    });
    expect(userId).toBe(USER_ID);
  });

  test("increments attempts and deletes otp after five wrong attempts", async () => {
    await authOtpService.createEmailVerificationOtp(USER_ID);
    const key = redisKeys.authOtp(
      authOtpService.PURPOSES.EMAIL_VERIFICATION,
      USER_ID,
    );

    for (let index = 1; index <= 4; index += 1) {
      await expect(
        authOtpService.consumeEmailVerificationOtp({
          userId: USER_ID,
          otp: "111111",
        }),
      ).rejects.toThrow("Email dogrulama kodu");
      expect(JSON.parse(store.get(key)).attempts).toBe(index);
    }

    await expect(
      authOtpService.consumeEmailVerificationOtp({
        userId: USER_ID,
        otp: "111111",
      }),
    ).rejects.toThrow("Email dogrulama kodu");
    expect(store.get(key)).toBeUndefined();
  });
});
