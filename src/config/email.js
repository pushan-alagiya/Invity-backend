const nodemailer = require("nodemailer");
const ejs = require("ejs");
const fs = require("fs").promises;
const path = require("path");
const logger = require("./logger");

// Email transporter configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USERNAME,
      pass: process.env.SMTP_PASSWORD,
    },
  });
};

// Load and compile email templates
const loadEmailTemplate = async (templateName) => {
  try {
    const templatePath = path.join(
      __dirname,
      "../templates/emails",
      `${templateName}.ejs`
    );
    const templateContent = await fs.readFile(templatePath, "utf-8");
    return templateContent;
  } catch (error) {
    logger.error(`Error loading email template ${templateName}:`, error);
    throw new Error(`Failed to load email template: ${templateName}`);
  }
};

// Send email function
const sendEmail = async (to, subject, html, text = null) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || "Invity Events"}" <${process.env.EMAIL_FROM}>`,
      to: to,
      subject: subject,
      html: html,
      text: text,
    };

    const result = await transporter.sendMail(mailOptions);
    logger.info(`Email sent successfully to ${to}:`, result.messageId);
    return result;
  } catch (error) {
    logger.error(`Error sending email to ${to}:`, error);
    throw error;
  }
};

// Send invitation email
const sendInvitationEmail = async (
  guest,
  event,
  templateData,
  confirmationUrl,
  customMessage = null
) => {
  try {
    const templateContent = await loadEmailTemplate("invitation");

    // Replace dynamic variables in custom message if provided
    let processedCustomMessage = customMessage;
    if (customMessage) {
      processedCustomMessage = customMessage
        .replace(/\{\{name\}\}/g, guest.name)
        .replace(/\{\{email\}\}/g, guest.email)
        .replace(/\{\{phone\}\}/g, guest.phone || "Not provided")
        .replace(
          /\{\{family_members\}\}/g,
          (guest.family_members || 0).toString()
        )
        .replace(/\{\{event_name\}\}/g, event.name)
        .replace(
          /\{\{event_date\}\}/g,
          new Date(event.start_date).toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        )
        .replace(
          /\{\{event_time\}\}/g,
          new Date(event.start_date).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })
        )
        .replace(/\{\{event_location\}\}/g, event.location || "TBD");
    }

    const emailData = {
      guestName: guest.name,
      eventName: event.name,
      eventDescription: event.description,
      eventDate: new Date(event.start_date).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      eventTime: new Date(event.start_date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      eventLocation: event.location || "TBD",
      eventType: event.type || "Event",
      confirmationUrl: confirmationUrl,
      declineUrl: confirmationUrl.replace("confirm", "decline"),
      templateData: templateData,
      customMessage: processedCustomMessage,
      year: new Date().getFullYear(),
    };

    const html = ejs.render(templateContent, emailData);
    const subject = `You're invited to ${event.name}!`;

    return await sendEmail(guest.email, subject, html);
  } catch (error) {
    logger.error("Error sending invitation email:", error);
    throw error;
  }
};

// Send bulk invitation emails
const sendBulkInvitations = async (
  guests,
  event,
  templateData,
  baseUrl,
  customMessage = null
) => {
  const results = [];

  for (const guest of guests) {
    try {
      const confirmationUrl = `${baseUrl}/api/events/confirm-invitation?guestId=${guest.id}&eventId=${event.id}&token=${encodeURIComponent(guest.email)}`;
      await sendInvitationEmail(
        guest,
        event,
        templateData,
        confirmationUrl,
        customMessage
      );
      results.push({ guestId: guest.id, success: true });
    } catch (error) {
      logger.error(`Failed to send invitation to ${guest.email}:`, error);
      results.push({ guestId: guest.id, success: false, error: error.message });
    }
  }

  return results;
};

module.exports = {
  sendEmail,
  sendInvitationEmail,
  sendBulkInvitations,
  createTransporter,
};
