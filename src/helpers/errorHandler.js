const { ValidationError } = require("express-validation");
const APIError = require("./apiError");
const { VALIDATION_ERROR, BAD_REQUEST, CATCH_ERROR } = require("./constants");
const logger = require("../config/logger");

const Handler = (err, req, res, next) => {
  // Response Object
  const response = {
    code: err.status,
    message: err.message,
    errors: err.errors === null ? { default: err.message } : err.errors,
    success: false,
  };
  res.status(err.status).json(response);
  res.end();
};

exports.ErrorHandler = Handler;

exports.ValidationErrorHandler = (err, req, res, next) => {
  let ConvertedError = err;
  // Instance of JOI Validation Errors
  if (err instanceof ValidationError) {
    // const getError = [];
    // Map all path errors
    // Object.keys(err.details).map((data) => {
    //   const errors = err.details[data].map((e) => ({
    //     location: data,
    //     message: e.message.replace(/[^\w\s]/gi, ''),
    //     field: e.path[0],
    //   }));
    //   if (errors && errors.length > 0) getError.push(errors);
    // });

    const errors = {};
    Object.keys(err.details).forEach((data) => {
      err.details[data].forEach((e) => {
        errors[e.path[0]] = e.message.replace(/[^\w\s]/gi, "");
      });
    });

    if (errors && Object.keys(errors).length > 0) errors;
    // Generating Error Response Structure
    ConvertedError = new APIError(
      VALIDATION_ERROR,
      errors,
      err.status || BAD_REQUEST
    );
  } else if (!(err instanceof APIError)) {
    const message =
      err?.response?.data?.error?.message || err?.message || CATCH_ERROR;
    if (typeof err?.status === "undefined" || err?.status > 400) {
      logger.error(
        `${req?.ip} - ${req?.method} - ${req?.originalUrl} - ${
          err?.status || err?.response?.status || 500
        } - ${message} - ${err?.stack} - ${JSON.stringify(err?.response?.data)}`
      );
    }
    ConvertedError = new APIError(
      message,
      null,
      err?.status || err?.response?.status
    );
  }
  return Handler(ConvertedError, req, res, next);
};

exports.thirdPartyErrorHandler = (location, error) => {
  logger.error(`Location:-${location} - Response:-${JSON.stringify(error)}`);
};
