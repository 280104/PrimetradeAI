const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

/**
 * Runs after validation chains and returns errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, {
      message: 'Validation failed',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
        value: err.value,
      })),
      statusCode: 422,
    });
  }
  next();
};

module.exports = { validate };
