const prisma = require("../config/prisma");

const authSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  passwordHash: true,
  emailVerifiedAt: true,
  phoneNumber: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  passengerProfile: true,
};

const publicSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  emailVerifiedAt: true,
  phoneNumber: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  passengerProfile: true,
};

const findByEmail = (email) =>
  prisma.user.findUnique({ where: { email }, select: publicSelect });

const findAuthByEmail = (email) =>
  prisma.user.findUnique({ where: { email }, select: authSelect });

const findById = (id) =>
  prisma.user.findUnique({ where: { id }, select: publicSelect });

const findAuthById = (id) =>
  prisma.user.findUnique({ where: { id }, select: authSelect });

const createPassenger = (data) =>
  prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash: data.passwordHash,
      emailVerifiedAt: data.emailVerifiedAt,
      phoneNumber: data.phoneNumber,
      role: data.role || "PASSENGER",
      passengerProfile: data.passengerProfile
        ? { create: data.passengerProfile }
        : undefined,
    },
    select: publicSelect,
  });

const createAdmin = (data) =>
  prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash: data.passwordHash,
      emailVerifiedAt: data.emailVerifiedAt,
      phoneNumber: data.phoneNumber,
      role: "ADMIN",
    },
    select: publicSelect,
  });

const updateProfile = (id, data) =>
  prisma.user.update({
    where: { id },
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      phoneNumber: data.phoneNumber,
      passengerProfile: data.passengerProfile
        ? {
            upsert: {
              create: data.passengerProfile,
              update: data.passengerProfile,
            },
          }
        : undefined,
    },
    select: publicSelect,
  });

const updateEmail = (id, email) =>
  prisma.user.update({
    where: { id },
    data: { email },
    select: publicSelect,
  });

const list = () =>
  prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: publicSelect,
  });

const updateStatus = (id, isActive) =>
  prisma.user.update({
    where: { id },
    data: { isActive },
    select: publicSelect,
  });

const markEmailVerified = (id) =>
  prisma.user.update({
    where: { id },
    data: { emailVerifiedAt: new Date() },
    select: publicSelect,
  });

const updatePasswordHash = (id, passwordHash) =>
  prisma.user.update({
    where: { id },
    data: { passwordHash },
    select: publicSelect,
  });

module.exports = {
  findByEmail,
  findAuthByEmail,
  findById,
  findAuthById,
  createPassenger,
  createAdmin,
  updateProfile,
  updateEmail,
  list,
  updateStatus,
  markEmailVerified,
  updatePasswordHash,
};
