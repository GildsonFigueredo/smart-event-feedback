"use strict";

const { createLogger, format, transports } = require("winston");

const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.errors({ stack: true }),
    process.env.NODE_ENV === "production"
      ? format.json()                          // estruturado p/ Cloud Logging
      : format.printf(({ timestamp, level, message, ...meta }) =>
          `${timestamp} [${level.toUpperCase()}] ${message} ${
            Object.keys(meta).length ? JSON.stringify(meta) : ""
          }`)
  ),
  transports: [new transports.Console()]
});

module.exports = logger;
