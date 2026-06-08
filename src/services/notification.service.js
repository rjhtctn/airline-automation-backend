const notificationRepository = require("../repositories/notification.repository");
const ApiError = require("../utils/ApiError");

const findMine = (userId) => notificationRepository.findMine(userId);

const markRead = async ({ id, userId }) => {
  const notification = await notificationRepository.findById(id);
  if (!notification) throw new ApiError(404, "Bildirim bulunamadi.");
  if (notification.userId !== userId)
    throw new ApiError(403, "Sadece kendi bildiriminizi guncelleyebilirsiniz.");
  return notificationRepository.markRead(id);
};

module.exports = {
  findMine,
  markRead,
};
