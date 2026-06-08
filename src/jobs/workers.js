require("dotenv").config();

const { Worker } = require("bullmq");
const redis = require("../config/redis");
const logger = require("../config/logger");
const processReservationExpire = require("./reservationExpire.job");
const processNotification = require("./notification.job");

const reservationWorker = new Worker(
  "reservationQueue",
  processReservationExpire,
  { connection: redis },
);
const notificationWorker = new Worker(
  "notificationQueue",
  processNotification,
  { connection: redis },
);

for (const worker of [reservationWorker, notificationWorker]) {
  worker.on("completed", (job) =>
    logger.info(`${job.queueName} job ${job.id} completed`),
  );
  worker.on("failed", (job, error) =>
    logger.error(`${job?.queueName} job ${job?.id} failed: ${error.message}`),
  );
}

logger.info("BullMQ workers started");
