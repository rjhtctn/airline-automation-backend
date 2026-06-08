module.exports = {
  testEnvironment: "node",
  testMatch: ["**/src/tests/**/*.test.js"],
  testPathIgnorePatterns: [
    "/node_modules/",
    "\\.http\\.test\\.js$",
    "\\.db\\.test\\.js$",
  ],
  clearMocks: true,
};
