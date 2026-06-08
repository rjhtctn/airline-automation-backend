class ApiResponse {
  static success(
    res,
    data = {},
    message = "Islem basarili.",
    statusCode = 200,
  ) {
    return res.status(statusCode).json({ success: true, message, data });
  }

  static error(res, message = "Hata mesaji", statusCode = 500, errors = []) {
    return res.status(statusCode).json({ success: false, message, errors });
  }
}

module.exports = ApiResponse;
