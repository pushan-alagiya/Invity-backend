const express = require("express");
const app = express();
const path = require("path");
const APIError = require("../helpers/apiError");
const {
  ValidationErrorHandler,
  ErrorHandler,
} = require("../helpers/errorHandler");

const cors = require("cors");
var morgan = require("morgan");
const { logType, morganConfig } = require("./envVars");
// const initializeCronJobs = require('../helpers/cron');
// require('../helpers/queueJobs');

// Parse JSON playload
app.use(express.json({ limit: "50mb" }));
// Parse URl-Encoded Data
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Morgan logging for api request in development & production
app.use(morgan(logType, morganConfig));

// Allowimg CORS
app.use(cors());
app.options("*", cors());

// Make Public folder static
app.use(express.static(path.join(__dirname, "../public")));

// Routes - /v1
app.use("/api/v1", require("../api/routes/"));

// Global Error Handler
app.use(ValidationErrorHandler);
app.use(ErrorHandler);

// Initialize Cron Jobs
// initializeCronJobs();

// Throw Path NOT FOUND
app.all("*", (req, res, next) => {
  const ApiError = new APIError(
    `Can't find ${req.originalUrl} on this server!`,
    null,
    404
  );
  return ErrorHandler(ApiError, req, res, next);
});

module.exports = app;
