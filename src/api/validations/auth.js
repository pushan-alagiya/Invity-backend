const Joi = require("joi");

module.exports = {
  Register: {
    body: Joi.object()
      .keys({
        name: Joi.string().required(),
        email: Joi.string().email().required(),
        phone_number: Joi.string().optional(),
        password: Joi.string().required(),
        roleId: Joi.number().optional(),
      })
      .options({ abortEarly: false }),
  },

  Login: {
    body: Joi.object()
      .keys({
        email: Joi.string().email().required(),
        password: Joi.string().required(),
      })
      .options({ abortEarly: false }),
  },

  ForgotPassword: {
    body: Joi.object()
      .keys({
        email: Joi.string().email().required(),
      })
      .options({ abortEarly: false }),
  },

  ResetPassword: {
    body: Joi.object()
      .keys({
        password: Joi.string().required(),
        token: Joi.string().required(),
      })
      .options({ abortEarly: false }),
  },
};
