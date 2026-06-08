const prisma = require("../config/prisma");

const create = (data) => prisma.notification.create({ data });

const createMany = (items) => {
  if (!items.length) return Promise.resolve({ count: 0 });
  return prisma.notification.createMany({ data: items });
};

const findMine = (userId) =>
  prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

const findById = (id) => prisma.notification.findUnique({ where: { id } });

const markRead = (id) =>
  prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

module.exports = {
  create,
  createMany,
  findMine,
  findById,
  markRead,
};
