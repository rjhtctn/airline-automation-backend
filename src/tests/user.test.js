const mockUserRepository = {
  findByEmail: jest.fn(),
  findById: jest.fn(),
  createAdmin: jest.fn(),
  updateStatus: jest.fn(),
};

const mockAuditLogService = {
  logAdminAction: jest.fn(),
};

jest.mock("../repositories/user.repository", () => mockUserRepository);
jest.mock("../services/auditLog.service", () => mockAuditLogService);
jest.mock("../utils/password", () => ({
  hashPassword: jest.fn().mockResolvedValue("HASHED_PASSWORD"),
}));

const userService = require("../services/user.service");

describe("user business rules", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("creates an admin user and writes audit log", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.createAdmin.mockResolvedValue({
      id: 20,
      firstName: "New",
      lastName: "Admin",
      email: "new.admin@example.com",
      role: "ADMIN",
      isActive: true,
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const result = await userService.createAdmin(
      {
        firstName: "New",
        lastName: "Admin",
        email: "new.admin@example.com",
        password: "Admin123",
        phoneNumber: "05555555555",
      },
      1,
    );

    expect(mockUserRepository.createAdmin).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: "New",
        lastName: "Admin",
        email: "new.admin@example.com",
        phoneNumber: "05555555555",
        passwordHash: "HASHED_PASSWORD",
        emailVerifiedAt: expect.any(Date),
      }),
    );
    expect(mockAuditLogService.logAdminAction).toHaveBeenCalledWith(
      expect.objectContaining({
        adminId: 1,
        action: "ADMIN_CREATED",
        entityName: "User",
        entityId: 20,
      }),
    );
    expect(result.role).toBe("ADMIN");
  });

  test("rejects duplicate email while creating admin", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 2,
      email: "new.admin@example.com",
    });

    await expect(
      userService.createAdmin(
        {
          firstName: "New",
          lastName: "Admin",
          email: "new.admin@example.com",
          password: "Admin123",
        },
        1,
      ),
    ).rejects.toThrow("Bu email adresi zaten kullaniliyor.");

    expect(mockUserRepository.createAdmin).not.toHaveBeenCalled();
    expect(mockAuditLogService.logAdminAction).not.toHaveBeenCalled();
  });

  test("prevents an admin from deactivating own account", async () => {
    mockUserRepository.findById.mockResolvedValue({
      id: 1,
      email: "admin@example.com",
      isActive: true,
      role: "ADMIN",
    });

    await expect(userService.updateStatus(1, false, 1)).rejects.toThrow(
      "Kullanici kendi hesabini pasif edemez.",
    );

    expect(mockUserRepository.updateStatus).not.toHaveBeenCalled();
    expect(mockAuditLogService.logAdminAction).not.toHaveBeenCalled();
  });
});
