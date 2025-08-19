const { createLogger, format, transports } = require("winston");
const { env } = require("./envVars");
const DailyRotateFile = require("winston-daily-rotate-file");

// {   error: 0,   warn: 1,   info: 2,   http: 3,  verbose: 4,   debug: 5,   silly: 6 } // logging priority
const formatParams = (info) => {
  const { timestamp, level, message, ...args } = info;
  const ts = timestamp.slice(0, 19).replace("T", " ");

  return `${ts} ${level}: ${message} ${
    Object.keys(args).length ? JSON.stringify(args, "", "") : ""
  }`;
};

const Format = format.combine(
  format.colorize(),
  format.timestamp(),
  format.align(),
  format.printf(formatParams)
);

const transportArray =
  env === "production"
    ? [] // [new transports.File({ filename: "error.log", level: "error" })]
    : [new transports.Console()];

transportArray.push(
  new DailyRotateFile({
    filename: "logs/error-%DATE%.log",
    datePattern: "YYYY-MM-DD",
    zippedArchive: true,
    maxSize: null,
    maxFiles: "2d",
    level: "error",
    format: Format,
    utc: true,
    auditFile: "logs/audit.json",
  })
);
const logger = createLogger({
  level: "info", // Default level instead of undefined Level
  format: Format,
  transports: transportArray,
});

module.exports = logger;
