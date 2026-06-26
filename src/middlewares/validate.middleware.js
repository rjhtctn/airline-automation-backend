const ApiError = require("../utils/ApiError");

const validate = (schema) => (req, res, next) => {
  const target = {
    body: req.body,
    params: req.params,
    query: req.query,
  };

  const result = schema.safeParse(target);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    console.log("Validation Errors:", errors);
    const detailedMessage = "Validation hatasi: " + errors.map(e => `${e.path}: ${e.message}`).join(", ");
    return next(new ApiError(400, detailedMessage, errors));
  }

  if (result.data.body) req.body = result.data.body;
  if (result.data.params) Object.assign(req.params, result.data.params);
  if (result.data.query) req.validatedQuery = result.data.query;
  return next();
};

module.exports = validate;
