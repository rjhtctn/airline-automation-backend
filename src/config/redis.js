const Redis = require("ioredis");
const env = require("./env");

const redis = new Redis(env.redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

module.exports = redis;
