const Joi = require("joi");

module.exports = {
  CreateProject: {
    body: Joi.object()
      .keys({
        name: Joi.string().required(),
        description: Joi.string().optional(),
        start_date: Joi.string().required(),
        end_date: Joi.string().required(),
        cover_image: Joi.string().optional().allow(""),
        status: Joi.string().optional(),
      })
      .options({ abortEarly: false }),
  },

  UpdateProject: {
    body: Joi.object()
      .keys({
        name: Joi.string().optional(),
        description: Joi.string().optional(),
        start_date: Joi.string().optional(),
        end_date: Joi.string().optional(),
        cover_image: Joi.string().optional().allow(""),
        status: Joi.string().optional(),
      })
      .options({ abortEarly: false }),
  },
};
