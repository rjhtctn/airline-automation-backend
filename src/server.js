const app = require("./app");
const env = require("./config/env");
const logger = require("./config/logger");

const PORT = env.port;
const HOST = env.host;

const server = app.listen(PORT, HOST, () => {
  logger.info(`Airline Automation API running on http://${HOST}:${PORT}`);
});

const shutdown = async () => {
  logger.info("Shutting down API server");
  server.close(() => process.exit(0));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

module.exports = server;
