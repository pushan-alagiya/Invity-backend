const { DB, USER, PASSWORD, HOST, DIALECT } = require("./envVars");

module.exports = {
  development: {
    username: USER || "root",
    password: PASSWORD || null,
    database: DB || "marriage",
    host: HOST || "127.0.0.1",
    dialect: DIALECT || "mysql",
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    logging: false,
  },
  test: {
    username: USER || "root",
    password: PASSWORD || null,
    database: DB || "marriage",
    host: HOST || "127.0.0.1",
    dialect: DIALECT || "mysql",
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    logging: false,
  },
  production: {
    username: USER || "root",
    password: PASSWORD || null,
    database: DB || "marriage",
    host: HOST,
    dialect: DIALECT || "mysql",
    pool: {
      max: 10,
      min: 2,
      acquire: 30000,
      idle: 10000,
    },
    logging: false,
  },
};
