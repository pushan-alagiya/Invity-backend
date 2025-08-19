const path = require("path");
const fs = require("fs");
const { translate } = require("google-translate-api-x");
const { generateGuestReportPDF } = require("../../utils/guestReportGenerator");
const { sendBulkInvitations } = require("../../config/email");

// Ensure the tmp/pdf directory exists
const ensurePdfDirectory = () => {
  const pdfDir = path.join(process.cwd(), "tmp", "pdf");
  if (!fs.existsSync(pdfDir)) {
    fs.mkdirSync(pdfDir, { recursive: true });
  }
  return pdfDir;
};

// ============ Load the models ============

const { sequelize } = require("../../models");
const { Op, fn, col, literal, where } = require("sequelize");

const {
  Project,
  ProjectEventHistory,
  Event,
  User,
  EventGuest,
  ProjectGuest,
  Template,
  Guest,
} = require("../../models");

// ============ Load the helpers ============

const {
  OK,
  BAD_REQUEST,
  USER_ROLE,
  RECORDS_FOUND,
  NOT_ACCESS,
  DUPLICATE_ERROR,
  RECORD_CREATED,
  RECORD_UPDATED,
  RECORD_DELETED,
  USER_NOT_FOUND,
  USER_ID_REQUIRED,
  USER_LOGIN,
  NO_RECORD_FOUND,
  UNAUTHORIZED,
  NOT_FOUND,
} = require("../../helpers/constants");

const {
  JWT_SECRET,
  JWT_EXPIRESIN,
  env,
  FRONTEND_BASE_URL,
} = require("../../config/envVars");

const { ErrorHandler } = require("../../helpers/errorHandler");
const APIError = require("../../helpers/apiError");
const { useFilter } = require("../../helpers/pagination");
const logger = require("../../config/logger");
const { sendEmail } = require("../../utils/emails/nodemailer");
const { changeLog } = require("../../utils/helper");
const { addUserWithLogs } = require("./user");
const { getRoles } = require("../../utils/helper");
const { permission } = require("process");
const ProjectPermissionUtils = require("../../utils/projectPermissionUtils");

// ============ Functions ==============

// ============ Controllers ============

// ============ Event ============

// Create a new event
exports.createEvent = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const {
      name,
      description,
      start_date,
      end_date,
      cover_image,
      location,
      type,
      status,
      long_description,
    } = req.body;
    const owner = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id: projectId },
    });

    if (!project) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      owner,
      projectId
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    const event = await Event.create({
      name,
      description,
      start_date,
      end_date,
      cover_image,
      location,
      type,
      status,
      project_id: projectId,
      long_description,
    });

    // Check if the event was created successfully
    if (!event) {
      const ApiError = new APIError(
        "Failed to create event",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Log the event creation
    await ProjectEventHistory.create({
      entity_type: "event",
      entity_id: event.id,
      field_name: "event",
      old_value: null,
      new_value: JSON.stringify(event),
      changed_by_user_id: owner,
    });

    return res.status(OK).json({
      message: RECORD_CREATED,
      data: project,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Get all events
exports.getEvents = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req?.user?.id;

    console.log("getEvents called with:", { projectId, userId });

    // Check if the project exists
    const project = await Project.findOne({
      where: { id: projectId },
    });

    console.log("Project found:", project ? "Yes" : "No");

    if (!project) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      projectId
    );

    console.log("User has access:", hasAccess);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    const events = await Event.findAll({
      where: { project_id: projectId },
      order: [["created_at", "DESC"]],
    });

    console.log("Events found:", events.length);

    // get count of events
    const eventCount = await Event.count({
      where: { project_id: projectId },
    });

    console.log("Event count:", eventCount);

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: {
        rows: events,
        count: eventCount,
      },
      success: true,
      code: OK,
    });
  } catch (error) {
    console.error("Error in getEvents:", error);
    logger.error(error);
    return next(error);
  }
};

// Get event details
exports.getEventDetails = async (req, res, next) => {
  try {
    const id = req?.params?.id;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(`Event does not exist`, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: event,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Update an event
exports.updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    await Event.update(req.body, { where: { id } });

    // Fetch the updated event
    const updatedEvent = await Event.findOne({ where: { id } });

    // Log the event update
    await ProjectEventHistory.create({
      entity_type: "event",
      entity_id: id,
      field_name: "event",
      old_value: JSON.stringify(event),
      new_value: JSON.stringify(updatedEvent),
      changed_by_user_id: userId,
    });

    return res.status(OK).json({
      message: RECORD_UPDATED,
      data: updatedEvent,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Delete an event
exports.deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    await Event.destroy({ where: { id } });

    return res.status(OK).json({
      message: RECORD_DELETED,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Get recent events
exports.getRecentEvents = async (req, res, next) => {
  try {
    const userId = req?.user?.id;
    const { projectId } = req.params;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id: projectId },
    });

    if (!project) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      projectId
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get all events
    const events = await Event.findAndCountAll({
      where: {
        project_id: projectId,
      },
      order: [["created_at", "DESC"]],
      limit: 5,
    });

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: events,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// ======== Event Guests ============================

// Get all guests
exports.getEventGuests = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { language } = req.query; // Get language query param

    const userId = req?.user?.id;

    // Check if the project exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get all guests
    const guests = await EventGuest.findAndCountAll({
      where: { event_id: id },
      include: [
        {
          model: ProjectGuest,
          as: "guest",
        },
      ],
    });

    // If language is provided, translate guest names
    if (
      language &&
      language !== "en" &&
      guests.rows &&
      guests.rows.length > 0
    ) {
      try {
        console.log("Translation requested for language:", language);
        console.log("Number of guests to translate:", guests.rows.length);

        // Extract all guest names for batch translation
        const guestNames = guests.rows.map(
          (eventGuest) => eventGuest.guest.name
        );

        console.log("Guest names to translate:", guestNames);

        // Translate all names in one batch request
        const translatedNames = await translate(guestNames, {
          from: "en", // Force source language to English
          to: language,
          forceBatch: true, // Use batch endpoint for better performance
          forceFrom: true, // Force source language
          forceTo: true, // Force target language
        });

        console.log("Translated names response:", translatedNames);

        // Add translated names to the response
        guests.rows = guests.rows.map((eventGuest, index) => {
          const translation = translatedNames[index];
          // Check if translation was successful and different from original
          const translatedName =
            translation &&
            translation.text &&
            translation.text !== eventGuest.guest.name
              ? translation.text
              : eventGuest.guest.name;

          console.log(
            `Translated ${eventGuest.guest.name} to ${translatedName}`
          );

          return {
            ...eventGuest.toJSON(),
            guest: {
              ...eventGuest.guest.toJSON(),
              translated_name: translatedName,
              original_name: eventGuest.guest.name,
            },
          };
        });
      } catch (translationError) {
        logger.error("Translation error:", translationError);
        console.error("Translation error details:", translationError);
        // If translation fails, add original names as translated names
        guests.rows = guests.rows.map((eventGuest) => ({
          ...eventGuest.toJSON(),
          guest: {
            ...eventGuest.guest.toJSON(),
            translated_name: eventGuest.guest.name,
            original_name: eventGuest.guest.name,
          },
        }));
      }
    } else {
      // If no language specified, add original names as translated names
      guests.rows = guests.rows.map((eventGuest) => ({
        ...eventGuest.toJSON(),
      }));
    }

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: guests,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Add guest to the event
exports.addGuestToEvent = async (req, res, next) => {
  try {
    const { guestId } = req.params;
    const { id } = req.body;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the guest exists
    const guest = await ProjectGuest.findOne({
      where: { id: guestId },
    });

    if (!guest) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the guest is already in the event
    const isGuestInEvent = await EventGuest.findOne({
      where: { event_id: id, guest_id: guestId },
    });

    if (isGuestInEvent) {
      const ApiError = new APIError(DUPLICATE_ERROR, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Add the guest to the event
    await EventGuest.create({ event_id: id, guest_id: guestId });

    return res.status(OK).json({
      message: RECORD_CREATED,
      data: guest,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Remove guest from the event
exports.removeGuestFromEvent = async (req, res, next) => {
  try {
    const { guestId } = req.params;
    const { id } = req.body;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Remove the guest from the event
    await EventGuest.destroy({ where: { event_id: id, guest_id: guestId } });

    return res.status(OK).json({
      message: RECORD_DELETED,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Update event expected members
exports.updateEventExpectedMembers = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { expectedMembers, guestId, status } = req.body;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update the event expected members
    await EventGuest.update(
      { expected_members: expectedMembers, status },
      { where: { event_id: id, guest_id: guestId } }
    );

    return res.status(OK).json({
      message: RECORD_UPDATED,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Generate PDF report for event guests
exports.generateEventGuestReportPDF = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      includePhone = false,
      includeEmail = false,
      customColumns = [],
      language = "en",
      showTranslatedNames = true,
    } = req.body;

    const userId = req?.user?.id;

    // Check if the event exists
    const event = await Event.findOne({
      where: { id },
    });

    if (!event) {
      const ApiError = new APIError(NO_RECORD_FOUND, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get all event guests with translation if needed
    let guests = await EventGuest.findAndCountAll({
      where: { event_id: id },
      include: [
        {
          model: ProjectGuest,
          as: "guest",
        },
      ],
    });

    // Apply translation if language is specified and not English
    if (
      language &&
      language !== "en" &&
      showTranslatedNames &&
      guests.rows &&
      guests.rows.length > 0
    ) {
      try {
        // Extract all guest names for batch translation
        const guestNames = guests.rows.map(
          (eventGuest) => eventGuest.guest.name
        );

        // Translate all names in one batch request
        const translatedNames = await translate(guestNames, {
          from: "en", // Force source language to English
          to: language,
          forceBatch: true, // Use batch endpoint for better performance
          forceFrom: true, // Force source language
          forceTo: true, // Force target language
        });

        // Add translated names to the response
        guests.rows = guests.rows.map((eventGuest, index) => {
          const translation = translatedNames[index];
          // Check if translation was successful and different from original
          const translatedName =
            translation &&
            translation.text &&
            translation.text !== eventGuest.guest.name
              ? translation.text
              : eventGuest.guest.name;

          return {
            ...eventGuest.toJSON(),
            guest: {
              ...eventGuest.guest.toJSON(),
              translated_name: translatedName,
              original_name: eventGuest.guest.name,
            },
          };
        });
      } catch (translationError) {
        // If translation fails, add original names as translated names
        guests.rows = guests.rows.map((eventGuest) => ({
          ...eventGuest.toJSON(),
          guest: {
            ...eventGuest.guest.toJSON(),
            translated_name: eventGuest.guest.name,
            original_name: eventGuest.guest.name,
          },
        }));
      }
    } else {
      // If no language specified, add original names as translated names
      guests.rows = guests.rows.map((eventGuest) => ({
        ...eventGuest.toJSON(),
      }));
    }

    // Generate PDF
    const pdfBuffer = await generateGuestReportPDF(event, guests.rows, {
      includePhone,
      includeEmail,
      customColumns,
      language,
      showTranslatedNames,
    });

    // Validate PDF buffer
    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error("Generated PDF is empty");
    }

    logger.info(`PDF generated successfully. Size: ${pdfBuffer.length} bytes`);

    // Save PDF to file
    const pdfDir = ensurePdfDirectory();
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `guest-report-${event.name.replace(/[^a-zA-Z0-9]/g, "-")}-${timestamp}.pdf`;
    const filePath = path.join(pdfDir, filename);

    fs.writeFileSync(filePath, pdfBuffer);
    logger.info(`PDF saved to: ${filePath}`);

    // Return file info instead of blob
    return res.status(OK).json({
      message: "PDF generated successfully",
      data: {
        filename: filename,
        filePath: filePath,
        size: pdfBuffer.length,
        downloadUrl: `/api/download-pdf/${filename}`,
        createdAt: new Date().toISOString(),
      },
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Download PDF file
exports.downloadPDF = async (req, res, next) => {
  try {
    const { filename } = req.params;

    // Validate filename to prevent directory traversal
    if (!filename || filename.includes("..") || filename.includes("/")) {
      const ApiError = new APIError("Invalid filename", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    const pdfDir = path.join(process.cwd(), "tmp", "pdf");
    const filePath = path.join(pdfDir, filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      const ApiError = new APIError("PDF file not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get file stats
    const stats = fs.statSync(filePath);

    // Set response headers for PDF download
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", stats.size);
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Pragma", "no-cache");

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    logger.info(`PDF downloaded: ${filename}`);
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Send invitations to event guests
exports.sendInvitations = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { subject, customMessage } = req.body;
    const userId = req.user.id;

    // Check if event exists and user has access
    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Check if user has access to this event's project
    const hasAccess = await ProjectPermissionUtils.canReadProject(
      userId,
      event.project_id
    );
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // Get event guests
    const eventGuests = await EventGuest.findAll({
      where: { event_id: eventId },
      include: [
        {
          model: ProjectGuest,
          as: "guest",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (eventGuests.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No guests found for this event",
      });
    }

    // Get default template
    const defaultTemplate = await Template.findOne({
      where: { project_id: event.project_id, is_default: true },
    });

    // Send invitations
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const results = await sendBulkInvitations(
      eventGuests.map((eg) => eg.guest),
      event,
      defaultTemplate?.template_data,
      baseUrl,
      customMessage
    );

    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    res.json({
      success: true,
      message: "Invitations sent successfully",
      data: {
        successful,
        failed,
        total: eventGuests.length,
        results,
      },
    });
  } catch (error) {
    logger.error("Error sending invitations:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send invitations",
      error: error.message,
    });
  }
};

// Confirm invitation
exports.confirmInvitation = async (req, res, next) => {
  try {
    const { guestId, eventId, token } = req.query;

    // Validate parameters
    if (!guestId || !eventId || !token) {
      const ApiError = new APIError(
        "Missing required parameters",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Find the event guest
    const eventGuest = await EventGuest.findOne({
      where: {
        event_id: eventId,
        guest_id: guestId,
      },
      include: [
        {
          model: Guest,
          as: "guest",
        },
      ],
    });

    if (!eventGuest) {
      const ApiError = new APIError("Invitation not found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Verify token (email)
    if (eventGuest.guest.email !== decodeURIComponent(token)) {
      const ApiError = new APIError(
        "Invalid confirmation link",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update status to confirmed
    await eventGuest.update({ status: "CONFIRMED" });

    // Log the confirmation
    await ProjectEventHistory.create({
      entity_type: "event_guest",
      entity_id: eventGuest.id,
      field_name: "status",
      old_value: "PENDING",
      new_value: "CONFIRMED",
      changed_by_user_id: eventGuest.guest_id, // Guest confirmed themselves
    });

    // Redirect to success page
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(
      `${frontendUrl}/invitation-confirmed?status=confirmed&eventId=${eventId}&guestId=${guestId}`
    );
  } catch (error) {
    logger.error("Error confirming invitation:", error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/invitation-confirmed?status=error`);
  }
};

// Decline invitation
exports.declineInvitation = async (req, res, next) => {
  try {
    const { guestId, eventId, token } = req.query;

    // Validate parameters
    if (!guestId || !eventId || !token) {
      const ApiError = new APIError(
        "Missing required parameters",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Find the event guest
    const eventGuest = await EventGuest.findOne({
      where: {
        event_id: eventId,
        guest_id: guestId,
      },
      include: [
        {
          model: Guest,
          as: "guest",
        },
      ],
    });

    if (!eventGuest) {
      const ApiError = new APIError("Invitation not found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Verify token (email)
    if (eventGuest.guest.email !== decodeURIComponent(token)) {
      const ApiError = new APIError(
        "Invalid confirmation link",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update status to declined
    await eventGuest.update({ status: "DECLINED" });

    // Log the decline
    await ProjectEventHistory.create({
      entity_type: "event_guest",
      entity_id: eventGuest.id,
      field_name: "status",
      old_value: "PENDING",
      new_value: "DECLINED",
      changed_by_user_id: eventGuest.guest_id, // Guest declined themselves
    });

    // Redirect to success page
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(
      `${frontendUrl}/invitation-confirmed?status=declined&eventId=${eventId}&guestId=${guestId}`
    );
  } catch (error) {
    logger.error("Error declining invitation:", error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/invitation-confirmed?status=error`);
  }
};
