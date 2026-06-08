const { Queue } = require("bullmq");
const redis = require("../config/redis");

const reservationQueue = new Queue("reservationQueue", { connection: redis });
const notificationQueue = new Queue("notificationQueue", { connection: redis });

module.exports = {
  reservationQueue,
  notificationQueue,
};
