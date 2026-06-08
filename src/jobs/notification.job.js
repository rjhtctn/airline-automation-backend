const logger = require("../config/logger");

const processNotification = async (job) => {
  logger.info(`Notification job processed: ${JSON.stringify(job.data)}`);
  return { delivered: true };
};

module.exports = processNotification;
