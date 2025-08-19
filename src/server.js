// const express = require("express");
const http = require("http");
const mysql = require("mysql2/promise");
const logger = require("./config/logger");
const app = require("./config/app");

const { env, port, HOST, USER, PASSWORD, DB } = require("./config/envVars");

const server = http.createServer(app);
const serverPort = port || 5000; // Default to port 5000 if not set

server.listen(serverPort, () => {
  console.log(`Server listening at http://localhost:${serverPort}`);
});

server.on("listening", async () => {
  try {
    // Connecting with MySql
    await mysql.createConnection({
      host: HOST,
      user: USER,
      password: PASSWORD,
    });

    // Connecting with the Database
    require("./models");

    logger.info(`Server Connected on ${`${env.toUpperCase()}_${serverPort}`}`);
  } catch (error) {
    logger.error("Error connecting to MySQL:", error);
  }
});

const onError = (error) => {
  if (error.syscall !== "listen") {
    throw error;
  }
  const bind = `Port ${serverPort}`;
  switch (error.code) {
    case "EADDRINUSE":
      logger.error(`${bind} is already in use`);
      process.exit(1);
      break;
    case "ECONNREFUSED":
      logger.error(`Unable to connect with the database server`);
      process.exit(1);
      break;
    default:
      throw error;
  }
};

server.on("error", onError);
