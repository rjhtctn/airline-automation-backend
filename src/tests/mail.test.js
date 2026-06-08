describe("mail service informational templates", () => {
  const setup = () => {
    jest.resetModules();

    const sendMail = jest.fn().mockResolvedValue({ messageId: "mail-id" });
    const info = jest.fn();

    jest.doMock("nodemailer", () => ({
      createTransport: jest.fn(() => ({ sendMail })),
    }));
    jest.doMock("../config/env", () => ({
      smtpHost: "smtp.example.com",
      smtpPort: 587,
      smtpSecure: false,
      smtpUser: "smtp_user",
      smtpPass: "smtp_password",
      mailFrom: "Airline Automation <no-reply@example.com>",
    }));
    jest.doMock("../config/logger", () => ({ info }));

    return {
      mailService: require("../services/mail.service"),
      sendMail,
      info,
    };
  };

  const renderedBody = (payload) =>
    `${payload.subject}\n${payload.text}\n${payload.html}`.toLowerCase();

  test("email verified message does not include otp, token, or links", async () => {
    const { mailService, sendMail } = setup();

    await mailService.sendEmailVerified({
      to: "rojhat@example.com",
      fullName: "Rojhat Cetin",
    });

    const payload = sendMail.mock.calls[0][0];
    const body = renderedBody(payload);

    expect(payload.to).toBe("rojhat@example.com");
    expect(body).toContain("hos geldiniz");
    expect(body).not.toMatch(/\b\d{6}\b/);
    expect(body).not.toContain("otp");
    expect(body).not.toContain("token");
    expect(body).not.toContain("http");
  });

  test("password changed message does not include otp, token, or links", async () => {
    const { mailService, sendMail } = setup();

    await mailService.sendPasswordChanged({
      to: "rojhat@example.com",
      fullName: "Rojhat Cetin",
    });

    const payload = sendMail.mock.calls[0][0];
    const body = renderedBody(payload);

    expect(payload.to).toBe("rojhat@example.com");
    expect(body).toContain("sifreniz degistirildi");
    expect(body).not.toMatch(/\b\d{6}\b/);
    expect(body).not.toContain("otp");
    expect(body).not.toContain("token");
    expect(body).not.toContain("http");
  });
});
