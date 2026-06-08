const mockUserRepository = {
  findByEmail: jest.fn(),
  findAuthByEmail: jest.fn(),
  findAuthById: jest.fn(),
  findById: jest.fn(),
  createPassenger: jest.fn(),
  markEmailVerified: jest.fn(),
  updatePasswordHash: jest.fn(),
};

const mockTokenService = {
  createTokenPair: jest.fn(),
  verifyAccessTokenIgnoreExpiration: jest.fn(),
  verifyRefreshToken: jest.fn(),
  isStoredRefreshToken: jest.fn(),
  revokeRefreshToken: jest.fn(),
  revokeAllRefreshTokensForUser: jest.fn(),
  revokeAllTokensForUser: jest.fn(),
  decodeRefreshTokenForRevoke: jest.fn(),
  blacklistAccessToken: jest.fn(),
  isAccessTokenBlacklisted: jest.fn(),
};

const mockAuthOtpService = {
  createEmailVerificationOtp: jest.fn(),
  consumeEmailVerificationOtp: jest.fn(),
  createPasswordResetOtp: jest.fn(),
  consumePasswordResetOtp: jest.fn(),
};

const mockMailService = {
  sendEmailVerification: jest.fn(),
  sendPasswordReset: jest.fn(),
  sendEmailVerified: jest.fn(),
  sendPasswordChanged: jest.fn(),
};

const mockLogger = {
  warn: jest.fn(),
};

jest.mock("../repositories/user.repository", () => mockUserRepository);
jest.mock("../services/token.service", () => mockTokenService);
jest.mock("../services/authOtp.service", () => mockAuthOtpService);
jest.mock("../services/mail.service", () => mockMailService);
jest.mock("../config/logger", () => mockLogger);
jest.mock("../utils/password", () => ({
  hashPassword: jest.fn().mockResolvedValue("HASH"),
  comparePassword: jest.fn().mockResolvedValue(true),
}));

const authService = require("../services/auth.service");

const expiredAccessPayload = () => ({
  sub: "2",
  exp: Math.floor(Date.now() / 1000) - 60,
});

const activeAccessPayload = () => ({
  sub: "2",
  exp: Math.floor(Date.now() / 1000) + 60,
});

describe("auth business rules", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTokenService.createTokenPair.mockResolvedValue({
      accessToken: "ACCESS_TOKEN",
      refreshToken: "REFRESH_TOKEN",
    });
    mockTokenService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockAuthOtpService.createEmailVerificationOtp.mockResolvedValue("123456");
    mockAuthOtpService.createPasswordResetOtp.mockResolvedValue("654321");
    mockMailService.sendEmailVerification.mockResolvedValue({
      messageId: "verification-mail",
    });
    mockMailService.sendPasswordReset.mockResolvedValue({
      messageId: "reset-mail",
    });
    mockMailService.sendEmailVerified.mockResolvedValue({
      messageId: "verified-mail",
    });
    mockMailService.sendPasswordChanged.mockResolvedValue({
      messageId: "password-changed-mail",
    });
  });

  test("rejects duplicate email registration", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 1,
      email: "rojhat@example.com",
    });

    await expect(
      authService.register({
        firstName: "Rojhat",
        lastName: "Cetin",
        email: "rojhat@example.com",
        password: "123456",
      }),
    ).rejects.toThrow("Bu email adresi zaten kullaniliyor.");
  });

  test("registers user without issuing tokens and sends verification email", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.createPassenger.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      role: "PASSENGER",
    });

    const result = await authService.register({
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      password: "123456",
    });

    expect(result).toEqual(
      expect.objectContaining({ id: 2, email: "rojhat@example.com" }),
    );
    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
    expect(mockAuthOtpService.createEmailVerificationOtp).toHaveBeenCalledWith(
      2,
    );
    expect(mockMailService.sendEmailVerification).toHaveBeenCalledWith(
      expect.objectContaining({ to: "rojhat@example.com", otp: "123456" }),
    );
  });

  test("rejects login for inactive users before password check", async () => {
    mockUserRepository.findAuthByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      passwordHash: "HASH",
      isActive: false,
      emailVerifiedAt: new Date(),
    });

    await expect(
      authService.login({ email: "rojhat@example.com", password: "123456" }),
    ).rejects.toThrow("Kullanici pasif durumda.");
  });

  test("rejects login for users with unverified email", async () => {
    mockUserRepository.findAuthByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      passwordHash: "HASH",
      isActive: true,
      emailVerifiedAt: null,
    });

    await expect(
      authService.login({ email: "rojhat@example.com", password: "123456" }),
    ).rejects.toThrow("Email adresi dogrulanmamis.");
    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
  });

  test("returns tokens after verified login", async () => {
    mockUserRepository.findAuthByEmail.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      role: "PASSENGER",
      passwordHash: "HASH",
      isActive: true,
      emailVerifiedAt: new Date(),
    });

    const result = await authService.login({
      email: "rojhat@example.com",
      password: "123456",
    });

    expect(result.accessToken).toBe("ACCESS_TOKEN");
    expect(result.refreshToken).toBe("REFRESH_TOKEN");
  });

  test("verifies email with a valid otp", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      emailVerifiedAt: null,
    });
    mockUserRepository.markEmailVerified.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      emailVerifiedAt: new Date(),
    });

    const result = await authService.verifyEmail({
      email: "rojhat@example.com",
      otp: "123456",
    });

    expect(mockAuthOtpService.consumeEmailVerificationOtp).toHaveBeenCalledWith(
      { userId: 2, otp: "123456" },
    );
    expect(mockUserRepository.markEmailVerified).toHaveBeenCalledWith(2);
    expect(mockMailService.sendEmailVerified).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "rojhat@example.com",
        fullName: "Rojhat Cetin",
      }),
    );
    expect(result.emailVerifiedAt).toBeTruthy();
  });

  test("does not send welcome email again when email is already verified", async () => {
    const verifiedAt = new Date();
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      emailVerifiedAt: verifiedAt,
    });

    const result = await authService.verifyEmail({
      email: "rojhat@example.com",
      otp: "123456",
    });

    expect(result.emailVerifiedAt).toBe(verifiedAt);
    expect(
      mockAuthOtpService.consumeEmailVerificationOtp,
    ).not.toHaveBeenCalled();
    expect(mockUserRepository.markEmailVerified).not.toHaveBeenCalled();
    expect(mockMailService.sendEmailVerified).not.toHaveBeenCalled();
  });

  test("keeps email verified when the informational welcome email fails", async () => {
    const verifiedUser = {
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      emailVerifiedAt: new Date(),
    };
    mockUserRepository.findByEmail.mockResolvedValue({
      ...verifiedUser,
      emailVerifiedAt: null,
    });
    mockUserRepository.markEmailVerified.mockResolvedValue(verifiedUser);
    mockMailService.sendEmailVerified.mockRejectedValueOnce(
      new Error("smtp down"),
    );

    const result = await authService.verifyEmail({
      email: "rojhat@example.com",
      otp: "123456",
    });

    expect(result).toBe(verifiedUser);
    expect(mockUserRepository.markEmailVerified).toHaveBeenCalledWith(2);
    expect(mockLogger.warn).toHaveBeenCalledWith(
      "Bilgi emaili gonderilemedi.",
      expect.objectContaining({
        type: "EMAIL_VERIFIED",
        userId: 2,
        email: "rojhat@example.com",
      }),
    );
  });

  test("rejects email verification when otp is invalid or expired", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      emailVerifiedAt: null,
    });
    mockAuthOtpService.consumeEmailVerificationOtp.mockRejectedValueOnce(
      new Error("Email dogrulama kodu gecersiz veya suresi dolmus."),
    );

    await expect(
      authService.verifyEmail({ email: "rojhat@example.com", otp: "000000" }),
    ).rejects.toThrow("Email dogrulama kodu");

    expect(mockUserRepository.markEmailVerified).not.toHaveBeenCalled();
    expect(mockMailService.sendEmailVerified).not.toHaveBeenCalled();
  });

  test("resends verification email for active unverified users", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      isActive: true,
      emailVerifiedAt: null,
    });

    const result = await authService.resendVerificationEmail({
      email: "rojhat@example.com",
    });

    expect(result).toEqual({ emailSent: true });
    expect(mockAuthOtpService.createEmailVerificationOtp).toHaveBeenCalledWith(
      2,
    );
    expect(mockMailService.sendEmailVerification).toHaveBeenCalledWith(
      expect.objectContaining({ to: "rojhat@example.com", otp: "123456" }),
    );
  });

  test("returns generic response without sending verification email for unknown users", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    const result = await authService.resendVerificationEmail({
      email: "missing@example.com",
    });

    expect(result).toEqual({ emailSent: true });
    expect(
      mockAuthOtpService.createEmailVerificationOtp,
    ).not.toHaveBeenCalled();
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();
  });

  test("does not resend verification email for already verified users", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      isActive: true,
      emailVerifiedAt: new Date(),
    });

    const result = await authService.resendVerificationEmail({
      email: "rojhat@example.com",
    });

    expect(result).toEqual({ emailSent: true });
    expect(
      mockAuthOtpService.createEmailVerificationOtp,
    ).not.toHaveBeenCalled();
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();
  });

  test("returns generic response when forgot password email is unknown", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    const result = await authService.forgotPassword({
      email: "missing@example.com",
    });

    expect(result).toEqual({ emailSent: true });
    expect(mockMailService.sendPasswordReset).not.toHaveBeenCalled();
  });

  test("sends password reset email for active users", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      isActive: true,
    });

    const result = await authService.forgotPassword({
      email: "rojhat@example.com",
    });

    expect(result).toEqual({ emailSent: true });
    expect(mockAuthOtpService.createPasswordResetOtp).toHaveBeenCalledWith(2);
    expect(mockMailService.sendPasswordReset).toHaveBeenCalledWith(
      expect.objectContaining({ to: "rojhat@example.com", otp: "654321" }),
    );
  });

  test("resets password and revokes refresh tokens", async () => {
    mockUserRepository.findAuthByEmail.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      isActive: true,
    });
    mockUserRepository.updatePasswordHash.mockResolvedValue({ id: 2 });

    const result = await authService.resetPassword({
      email: "rojhat@example.com",
      otp: "654321",
      newPassword: "NewPass123",
    });

    expect(result).toEqual({ passwordReset: true });
    expect(mockAuthOtpService.consumePasswordResetOtp).toHaveBeenCalledWith({
      userId: 2,
      otp: "654321",
    });
    expect(mockUserRepository.updatePasswordHash).toHaveBeenCalledWith(
      2,
      "HASH",
    );
    expect(mockTokenService.revokeAllRefreshTokensForUser).toHaveBeenCalledWith(
      2,
    );
    expect(mockMailService.sendPasswordChanged).toHaveBeenCalledWith(
      expect.objectContaining({ to: "rojhat@example.com" }),
    );
  });

  test("keeps password reset successful when the password changed email fails", async () => {
    mockUserRepository.findAuthByEmail.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      isActive: true,
    });
    mockUserRepository.updatePasswordHash.mockResolvedValue({ id: 2 });
    mockMailService.sendPasswordChanged.mockRejectedValueOnce(
      new Error("smtp down"),
    );

    const result = await authService.resetPassword({
      email: "rojhat@example.com",
      otp: "654321",
      newPassword: "NewPass123",
    });

    expect(result).toEqual({ passwordReset: true });
    expect(mockTokenService.revokeAllRefreshTokensForUser).toHaveBeenCalledWith(
      2,
    );
    expect(mockLogger.warn).toHaveBeenCalledWith(
      "Bilgi emaili gonderilemedi.",
      expect.objectContaining({
        type: "PASSWORD_CHANGED",
        userId: 2,
        email: "rojhat@example.com",
      }),
    );
  });

  test("refreshes tokens only after verifying expired access token signature", async () => {
    mockTokenService.verifyAccessTokenIgnoreExpiration.mockReturnValue(
      expiredAccessPayload(),
    );
    mockTokenService.verifyRefreshToken.mockReturnValue({
      sub: "2",
      jti: "refresh-id",
    });
    mockTokenService.isStoredRefreshToken.mockResolvedValue(true);
    mockUserRepository.findAuthById.mockResolvedValue({
      id: 2,
      firstName: "Rojhat",
      lastName: "Cetin",
      email: "rojhat@example.com",
      role: "PASSENGER",
      isActive: true,
      emailVerifiedAt: new Date(),
    });

    const result = await authService.refreshToken({
      expiredAccessToken: "EXPIRED_ACCESS_TOKEN",
      refreshToken: "REFRESH_TOKEN",
    });

    expect(
      mockTokenService.verifyAccessTokenIgnoreExpiration,
    ).toHaveBeenCalledWith("EXPIRED_ACCESS_TOKEN");
    expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledWith({
      sub: "2",
      jti: "refresh-id",
    });
    expect(mockTokenService.blacklistAccessToken).toHaveBeenCalledWith(
      "EXPIRED_ACCESS_TOKEN",
    );
    expect(result.accessToken).toBe("ACCESS_TOKEN");
  });

  test("rejects refresh when access token has not expired yet", async () => {
    mockTokenService.verifyAccessTokenIgnoreExpiration.mockReturnValue(
      activeAccessPayload(),
    );

    await expect(
      authService.refreshToken({
        expiredAccessToken: "ACTIVE_ACCESS_TOKEN",
        refreshToken: "REFRESH_TOKEN",
      }),
    ).rejects.toThrow("Access token henuz suresi dolmamis.");

    expect(mockTokenService.verifyRefreshToken).not.toHaveBeenCalled();
    expect(mockTokenService.revokeRefreshToken).not.toHaveBeenCalled();
    expect(mockTokenService.blacklistAccessToken).not.toHaveBeenCalled();
    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
  });

  test("rejects refresh when expired access token was already used", async () => {
    mockTokenService.isAccessTokenBlacklisted.mockResolvedValue(true);

    await expect(
      authService.refreshToken({
        expiredAccessToken: "EXPIRED_ACCESS_TOKEN",
        refreshToken: "REFRESH_TOKEN",
      }),
    ).rejects.toThrow("Access token daha once kullanilmis.");

    expect(
      mockTokenService.verifyAccessTokenIgnoreExpiration,
    ).not.toHaveBeenCalled();
    expect(mockTokenService.verifyRefreshToken).not.toHaveBeenCalled();
    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
  });

  test("revokes all user tokens when a revoked refresh token is reused", async () => {
    mockTokenService.verifyAccessTokenIgnoreExpiration.mockReturnValue(
      expiredAccessPayload(),
    );
    mockTokenService.verifyRefreshToken.mockReturnValue({
      sub: "2",
      jti: "refresh-id",
    });
    mockTokenService.isStoredRefreshToken.mockResolvedValue(false);

    await expect(
      authService.refreshToken({
        expiredAccessToken: "EXPIRED_ACCESS_TOKEN",
        refreshToken: "REVOKED_REFRESH_TOKEN",
      }),
    ).rejects.toThrow("tum oturumlar sonlandirildi");

    expect(mockTokenService.revokeAllTokensForUser).toHaveBeenCalledWith("2");
    expect(mockTokenService.revokeRefreshToken).not.toHaveBeenCalled();
    expect(mockTokenService.blacklistAccessToken).toHaveBeenCalledWith(
      "EXPIRED_ACCESS_TOKEN",
    );
    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
  });

  test("rejects refresh for users with unverified email", async () => {
    mockTokenService.verifyAccessTokenIgnoreExpiration.mockReturnValue(
      expiredAccessPayload(),
    );
    mockTokenService.verifyRefreshToken.mockReturnValue({
      sub: "2",
      jti: "refresh-id",
    });
    mockTokenService.isStoredRefreshToken.mockResolvedValue(true);
    mockUserRepository.findAuthById.mockResolvedValue({
      id: 2,
      email: "rojhat@example.com",
      role: "PASSENGER",
      isActive: true,
      emailVerifiedAt: null,
    });

    await expect(
      authService.refreshToken({
        expiredAccessToken: "EXPIRED_ACCESS_TOKEN",
        refreshToken: "REFRESH_TOKEN",
      }),
    ).rejects.toThrow("Email adresi dogrulanmamis.");

    expect(mockTokenService.createTokenPair).not.toHaveBeenCalled();
  });

  test("rejects refresh when expired access token signature is invalid", async () => {
    mockTokenService.verifyAccessTokenIgnoreExpiration.mockImplementation(
      () => {
        throw new Error("invalid signature");
      },
    );

    await expect(
      authService.refreshToken({
        expiredAccessToken: "TAMPERED_ACCESS_TOKEN",
        refreshToken: "REFRESH_TOKEN",
      }),
    ).rejects.toThrow("Access token okunamadi.");

    expect(mockTokenService.verifyRefreshToken).not.toHaveBeenCalled();
  });
});
