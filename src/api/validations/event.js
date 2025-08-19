const Joi = require("joi");

module.exports = {
  CreateEvent: {
    body: Joi.object()
      .keys({
        name: Joi.string().required(),
        description: Joi.string().optional(),
        long_description: Joi.string().optional(),
        start_date: Joi.string().required(),
        end_date: Joi.string().required(),
        location: Joi.string().optional(),
        logo: Joi.string().optional().allow(""),
        type: Joi.string().optional(),
        status: Joi.string().optional(),
      })
      .options({ abortEarly: false }),
  },

  UpdateEvent: {
    body: Joi.object()
      .keys({
        name: Joi.string().optional(),
        description: Joi.string().optional(),
        start_date: Joi.string().optional(),
        end_date: Joi.string().optional(),
        location: Joi.string().optional(),
        logo: Joi.string().optional().allow(""),
        type: Joi.string().optional(),
        status: Joi.string().optional(),
        project_id: Joi.number().optional(),
        long_description: Joi.string().optional(),
      })
      .options({ abortEarly: false }),
  },
};
