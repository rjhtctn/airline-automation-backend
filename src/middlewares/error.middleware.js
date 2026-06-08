const { Prisma } = require("@prisma/client");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const env = require("../config/env");
const logger = require("../config/logger");

const prismaMessage = (error) => {
  if (error.code === "P2002")
    return "Benzersiz olmasi gereken bir alan tekrar kullanildi.";
  if (error.code === "P2025") return "Kayit bulunamadi.";
  if (error.code === "P2003") return "Iliskili kayit bulunamadi.";
  return "Veritabani hatasi.";
};

const errorMiddleware = (err, req, res, next) => {
  const isPrisma = err instanceof Prisma.PrismaClientKnownRequestError;
  const statusCode = err.statusCode || (isPrisma ? 400 : 500);
  const message =
    env.nodeEnv === "production" && statusCode >= 500
      ? "Sunucu hatasi."
      : isPrisma
        ? prismaMessage(err)
        : err.message || "Sunucu hatasi.";
  const errors = err.errors || [];

  if (statusCode >= 500) logger.error(err);

  const payloadErrors =
    env.nodeEnv === "production" && statusCode >= 500 ? [] : errors;
  return ApiResponse.error(res, message, statusCode, payloadErrors);
};

module.exports = errorMiddleware;
