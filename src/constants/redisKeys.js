module.exports = {
  accessToken: (userId, jti) => `access-token:${userId}:${jti}`,
  accessTokenPattern: (userId) => `access-token:${userId}:*`,
  refreshToken: (userId, jti) => `refresh-token:${userId}:${jti}`,
  refreshTokenPattern: (userId) => `refresh-token:${userId}:*`,
  accessBlacklist: (token) => `blacklist:access:${token}`,
  authOtp: (purpose, userId) => `auth-otp:${purpose}:${userId}`,
  seatLock: (flightId, seatId) => `seat-lock:${flightId}:${seatId}`,
  seatLockPattern: (flightId) => `seat-lock:${flightId}:*`,
};
