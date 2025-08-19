const app = require("express").Router();
const { validate } = require("express-validation");
const {
  Register,
  Login,
  ForgotPassword,
  ResetPassword,
} = require("../validations/auth");
const controller = require("../controllers/auth");
const auth = require("../../middleware/auth");

app.route("/register").post(validate(Register), controller.register);

app.route("/login").post(validate(Login), controller.login);

// app
//   .route('/forgot-password')
//   .post(validate(ForgotPassword), controller.forgotPassword);

// app
//   .route('/reset-password')
//   .post(validate(ResetPassword), controller.resetPassword);

// app.route('/is-valid-reset-page').get(controller.isValidResetPage);

// app.route('/verify-email').get(controller.verifyEmail);

// app.route('/login-with-token').get(controller.loginWithToken);

module.exports = app;
