jest.mock("../config/logger", () => ({ error: jest.fn() }));

const env = require("../config/env");
const errorMiddleware = require("../middlewares/error.middleware");

const buildResponse = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res;
};

describe("error middleware", () => {
  const originalNodeEnv = env.nodeEnv;

  afterEach(() => {
    env.nodeEnv = originalNodeEnv;
    jest.clearAllMocks();
  });

  test("masks internal server error messages in production", () => {
    env.nodeEnv = "production";
    const res = buildResponse();

    errorMiddleware(new Error("database password leaked"), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Sunucu hatasi.",
      errors: [],
    });
  });
});
