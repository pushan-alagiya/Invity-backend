const { name } = require("ejs");
const Joi = require("joi");

module.exports = {
  AddGuest: {
    body: Joi.object()
      .keys({
        user_id: Joi.number().optional(),
        name: Joi.string().required(),
        email: Joi.string().optional(),
        phone: Joi.string().optional(),
        family_members: Joi.number().required(),
        expected_members: Joi.number().required(),
        extra_info: Joi.object().optional(),
        position: Joi.number().optional(),
      })
      .options({ abortEarly: false }),
  },
};
