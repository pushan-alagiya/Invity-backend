const Joi = require("joi");

module.exports = {
  CreateUser: {
    body: Joi.object()
      .keys({
        channel_id: Joi.string().required(),
        type: Joi.string().required(),
        email: Joi.string().email().required(),
        companyName: Joi.string().optional().allow(""),
        fname: Joi.string().required(),
        lname: Joi.string().required(),
        address: Joi.string().optional().allow(""),
        phone: Joi.string().optional().allow(""),
        city: Joi.string().optional().allow(""),
        state: Joi.string().optional().allow(""),
        zip: Joi.string().optional().allow(""),
        officePhone: Joi.string().optional().allow(""),
        recieveOffers: Joi.boolean().required(),
        paidInvoice: Joi.boolean().required(),
        aniversaryEmail: Joi.boolean().required(),
        value: Joi.number().optional().allow(null),
        valueMode: Joi.string().optional().allow(null),
      })
      .options({ abortEarly: false }),
  },
};
