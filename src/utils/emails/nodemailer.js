const nodemailer = require('nodemailer');
const ejs = require('ejs');
const path = require('path');
const { thirdPartyErrorHandler } = require('../../helpers/errorHandler');
const logger = require('../../config/logger');

const {
  EMAIL_FROM,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USERNAME,
  SMTP_PASSWORD,
} = require('../../config/envVars');

let mailTransporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  auth: {
    user: SMTP_USERNAME,
    pass: SMTP_PASSWORD,
  },
});

const sendMail = async (
  mailOptions = {
    from: EMAIL_FROM,
    to,
    subject: 'My Mail',
    html: '<h2>My Mail</h2>',
    attachments: [],
  }
) => {
  try {
    // Sending email
    const info = await mailTransporter.sendMail({
      from: EMAIL_FROM,
      to: mailOptions.to,
      subject: mailOptions.subject,
      html: mailOptions.html,
      attachments: mailOptions.attachments,
    });

    logger.info('Email sent: ' + info.response);
  } catch (error) {
    thirdPartyErrorHandler('sendMail', error?.stack);
    logger.error('Failed to send email: ' + error.message);
  }
};

module.exports.sendEmail = async (templateInfo) => {
  try {
    const { template_name, template_data, to, subject, attachments } =
      templateInfo;
    const html = await ejs.renderFile(
      path.join(__dirname, `/templates/${template_name}.ejs`),

      template_data
    );
    const emailOptions = {
      to: to,
      subject: subject,
      html: html,
      attachments: attachments || [],
    };
    sendMail(emailOptions); // Fire and forget

    // Return immediately
    return {
      res: 1,
      msg: 'Email sending initiated.',
    };
  } catch (error) {
    thirdPartyErrorHandler('sendEmail', error?.stack);
    throw error; // Rethrow the error to be handled by the caller
  }
};
