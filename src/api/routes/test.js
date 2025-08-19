const app = require("express").Router();
const controller = require("../controllers/test");

app.route("/").get(controller.test);
app.route("/admin-test").get(controller.adminTest);

module.exports = app;
