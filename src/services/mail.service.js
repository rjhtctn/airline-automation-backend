const nodemailer = require("nodemailer");

const env = require("../config/env");
const logger = require("../config/logger");
const ApiError = require("../utils/ApiError");

let transporter;

const ensureSmtpConfigured = () => {
  if (!env.smtpHost || !env.mailFrom) {
    throw new ApiError(500, "SMTP ayarlari eksik.");
  }
};

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getTransporter = () => {
  ensureSmtpConfigured();
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth:
        env.smtpUser && env.smtpPass
          ? { user: env.smtpUser, pass: env.smtpPass }
          : undefined,
    });
  }
  return transporter;
};

const sendMail = async ({ to, subject, text, html, type }) => {
  const info = await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });
  logger.info("Email gonderildi.", { type, to, messageId: info.messageId });
  return info;
};

const sendEmailVerification = ({ to, fullName, otp }) => {
  const safeName = escapeHtml(fullName);
  return sendMail({
    to,
    type: "EMAIL_VERIFICATION",
    subject: "Email adresinizi dogrulayin",
    text: [
      `Merhaba ${fullName || ""}`.trim(),
      "Airline Automation hesabinizi kullanmak icin email adresinizi dogrulayin.",
      `Dogrulama kodunuz: ${otp}`,
      "Bu kod 10 dakika gecerlidir.",
    ].join("\n\n"),
    html: `
      <p>Merhaba ${safeName}</p>
      <p>Airline Automation hesabinizi kullanmak icin email adresinizi dogrulayin.</p>
      <p>Dogrulama kodunuz: <strong>${otp}</strong></p>
      <p>Bu kod 10 dakika gecerlidir.</p>
    `,
  });
};

const sendPasswordReset = ({ to, fullName, otp }) => {
  const safeName = escapeHtml(fullName);
  return sendMail({
    to,
    type: "PASSWORD_RESET",
    subject: "Sifre sifirlama talebi",
    text: [
      `Merhaba ${fullName || ""}`.trim(),
      "Sifrenizi sifirlamak icin asagidaki kod ile yeni sifrenizi belirleyin.",
      `Sifre sifirlama kodunuz: ${otp}`,
      "Bu kod 10 dakika gecerlidir. Talebi siz baslatmadiysaniz bu emaili yok sayabilirsiniz.",
    ].join("\n\n"),
    html: `
      <p>Merhaba ${safeName}</p>
      <p>Sifrenizi sifirlamak icin asagidaki kod ile yeni sifrenizi belirleyin.</p>
      <p>Sifre sifirlama kodunuz: <strong>${otp}</strong></p>
      <p>Bu kod 10 dakika gecerlidir. Talebi siz baslatmadiysaniz bu emaili yok sayabilirsiniz.</p>
    `,
  });
};

const sendEmailVerified = ({ to, fullName }) => {
  const safeName = escapeHtml(fullName);
  return sendMail({
    to,
    type: "EMAIL_VERIFIED",
    subject: "Email adresiniz dogrulandi",
    text: [
      `Merhaba ${fullName || ""}`.trim(),
      "Email adresiniz basariyla dogrulandi.",
      "Airline Automation'a hos geldiniz. Artik hesabinizla giris yapabilirsiniz.",
    ].join("\n\n"),
    html: `
      <p>Merhaba ${safeName}</p>
      <p>Email adresiniz basariyla dogrulandi.</p>
      <p>Airline Automation'a hos geldiniz. Artik hesabinizla giris yapabilirsiniz.</p>
    `,
  });
};

const sendPasswordChanged = ({ to, fullName }) => {
  const safeName = escapeHtml(fullName);
  return sendMail({
    to,
    type: "PASSWORD_CHANGED",
    subject: "Sifreniz degistirildi",
    text: [
      `Merhaba ${fullName || ""}`.trim(),
      "Airline Automation hesabiniza ait sifre basariyla degistirildi.",
      "Bu islemi siz yapmadiysaniz lutfen hemen destek ekibiyle iletisime gecin.",
    ].join("\n\n"),
    html: `
      <p>Merhaba ${safeName}</p>
      <p>Airline Automation hesabiniza ait sifre basariyla degistirildi.</p>
      <p>Bu islemi siz yapmadiysaniz lutfen hemen destek ekibiyle iletisime gecin.</p>
    `,
  });
};

module.exports = {
  escapeHtml,
  sendEmailVerification,
  sendPasswordReset,
  sendEmailVerified,
  sendPasswordChanged,
};
