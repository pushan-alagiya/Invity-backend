const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const { translate } = require("google-translate-api-x");

// ============ Load the models ============

const { sequelize } = require("../../models");
const { Op, fn, col, literal, where } = require("sequelize");

const {
  Project,
  ProjectEventHistory,
  ProjectGuest,
  ProjectGuestLog,
  User,
  UserRole,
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

// Add project guests
exports.addGuest = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      name,
      email,
      phone,
      family_members,
      expected_members,
      extra_info,
      position,
    } = req.body;

    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne(
      {
        where: { id },
      },
      {
        transaction,
      }
    );

    if (!project) {
      const ApiError = new APIError("Project Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user is already a guest in the project
    const existingGuest = await ProjectGuest.findOne(
      {
        where: { project_id: id, name: name },
      },
      {
        transaction,
      }
    );

    if (existingGuest) {
      const ApiError = new APIError(
        "Guest already exists in this project",
        null,
        DUPLICATE_ERROR
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Create a new guest
    const guest = await ProjectGuest.create(
      {
        project_id: id,
        name,
        email,
        phone,
        family_members,
        expected_members,
        extra_info,
        position,
      },
      {
        transaction,
      }
    );

    // Log the guest creation
    await ProjectGuestLog.create(
      {
        project_guest_id: guest.id,
        action: "guest_added",
        description: `Guest added to project ${project.name}`,
      },
      {
        transaction,
      }
    );

    // Commit the transaction
    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_CREATED,
      data: guest,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    // Rollback the transaction in case of an error
    await transaction.rollback();
    return next(error);
  }
};

// Get project guests
exports.getGuests = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      language,
      search,
      sortBy = "position",
      sortOrder = "ASC",
      page = 1,
      limit = 50,
    } = req.query; // Get query params

    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError("Project Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Build where clause for search
    const whereClause = { project_id: id };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
        { extra_info: { [Op.like]: `%${search}%` } },
      ];
    }

    // Validate sortBy field
    const allowedSortFields = [
      "name",
      "email",
      "phone",
      "family_members",
      "expected_members",
      "created_at",
      "position",
    ];
    const validSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "position";

    // Validate sortOrder
    const validSortOrder = ["ASC", "DESC"].includes(sortOrder.toUpperCase())
      ? sortOrder.toUpperCase()
      : "ASC";

    // Calculate offset for pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Get guests with search, sorting, and pagination
    const guests = await ProjectGuest.findAndCountAll({
      where: whereClause,
      order: [
        [validSortBy, validSortOrder],
        ["position", "ASC"], // Secondary sort by position
      ],
      limit: parseInt(limit),
      offset: offset,
    });

    // If language is provided, translate guest names
    if (
      language &&
      language !== "en" &&
      guests.rows &&
      guests.rows.length > 0
    ) {
      try {
        // Extract all guest names for batch translation
        const guestNames = guests.rows.map((guest) => guest.name);

        // Translate all names in one batch request
        const translatedNames = await translate(guestNames, {
          from: "en", // Force source language to English
          to: language,
          forceBatch: true, // Use batch endpoint for better performance
          forceFrom: true, // Force source language
          forceTo: true, // Force target language
        });

        // Add translated names to the response
        guests.rows = guests.rows.map((guest, index) => {
          const translation = translatedNames[index];
          // Check if translation was successful and different from original
          const translatedName =
            translation && translation.text && translation.text !== guest.name
              ? translation.text
              : guest.name;

          return {
            ...guest.toJSON(),
            translated_name: translatedName,
            original_name: guest.name,
          };
        });
      } catch (translationError) {
        logger.error("Translation error:", translationError);
        // If translation fails, add original names as translated names
        guests.rows = guests.rows.map((guest) => ({
          ...guest.toJSON(),
          translated_name: guest.name,
          original_name: guest.name,
        }));
      }
    } else {
      // If no language specified, add original names as translated names
      guests.rows = guests.rows.map((guest) => ({
        ...guest.toJSON(),
      }));
    }

    // Add pagination metadata
    const totalPages = Math.ceil(guests.count / parseInt(limit));
    const currentPage = parseInt(page);

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: {
        ...guests,
        pagination: {
          currentPage,
          totalPages,
          totalItems: guests.count,
          itemsPerPage: parseInt(limit),
          hasNextPage: currentPage < totalPages,
          hasPrevPage: currentPage > 1,
        },
      },
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Remove project guests
exports.removeGuest = async (req, res, next) => {
  try {
    const { id, guestId } = req.params;

    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError(RECORDS_FOUND, RECORDS_FOUND, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, NOT_ACCESS);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Delete the guest
    await ProjectGuest.destroy({ where: { id: guestId } });

    // Log the guest removal
    await ProjectGuestLog.create({
      project_guest_id: guestId,
      action: "guest_removed",
      description: `Guest removed from project ${project.name}`,
    });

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

// Get project guest logs
exports.getGuestLogs = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError(RECORDS_FOUND, RECORDS_FOUND, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, NOT_ACCESS);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get all guest logs
    const guestLogs = await ProjectGuestLog.findAndCountAll({
      where: { project_guest_id: id },
    });

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: guestLogs,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Update a guest
exports.updateGuest = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { guestId } = req.params;
    const {
      name,
      email,
      phone,
      family_members,
      expected_members,
      extra_info,
      position,
    } = req.body;
    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError("Project Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the guest exists
    const existingGuest = await ProjectGuest.findOne({
      where: { id: guestId, project_id: id },
    });

    if (!existingGuest) {
      const ApiError = new APIError("Guest Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update the guest
    await ProjectGuest.update(
      {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone }),
        ...(family_members && { family_members }),
        ...(expected_members && { expected_members }),
        ...(extra_info && { extra_info }),
        ...(position && { position }),
      },
      {
        where: { id: guestId, project_id: id },
        transaction,
      }
    );

    // Log the guest update
    await ProjectGuestLog.create(
      {
        project_guest_id: guestId,
        action: "guest_updated",
        description: `Guest updated in project ${project.name}`,
      },
      {
        transaction,
      }
    );

    // Commit the transaction
    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_UPDATED,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    // Rollback the transaction in case of an error
    await transaction.rollback();
    return next(error);
  }
};

// Update guest position request body - positions: [{id: 1, position: 1}, {id: 7, position: 2}]
exports.updateGuestPosition = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { positions } = req.body;
    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne(
      {
        where: { id },
      },
      { transaction }
    );

    if (!project) {
      const ApiError = new APIError("Project Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Validate that all guests belong to this project
    const guestIds = positions.map((p) => p.id);
    const existingGuests = await ProjectGuest.findAll({
      where: {
        id: guestIds,
        project_id: id,
      },
      transaction,
    });

    if (existingGuests.length !== guestIds.length) {
      const ApiError = new APIError(
        "Some guests not found in this project",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update all guest positions in a single bulk operation
    const updatePromises = positions.map((position) =>
      ProjectGuest.update(
        { position: position.position },
        {
          where: { id: position.id, project_id: id },
          transaction,
        }
      )
    );

    await Promise.all(updatePromises);

    // Log the guest position update
    await ProjectGuestLog.create(
      {
        project_guest_id: guestIds[0], // Log with first guest ID
        action: "guest_position_updated",
        description: `Guest positions updated in project ${project.name}`,
      },
      { transaction }
    );

    // Commit the transaction
    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_UPDATED,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    // Rollback the transaction in case of an error
    await transaction.rollback();
    return next(error);
  }
};

// Import guest from JSON contacts data
exports.importGuestFromVcforCSV = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { contacts } = req.body;
    const userId = req?.user?.id;

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError("Project Not Found", null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Validate contacts data
    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      const ApiError = new APIError(
        "Invalid contacts data. Please provide a valid array of contacts.",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Process and import contacts
    const importedGuests = [];
    const errors = [];

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];

      try {
        // Validate required fields
        if (!contact.name || (!contact.email && !contact.phone)) {
          errors.push(
            `Contact ${i + 1}: Missing required fields (name and either email or phone)`
          );
          continue;
        }

        // Check if guest already exists
        const existingGuest = await ProjectGuest.findOne({
          where: {
            project_id: id,
            [Op.or]: [{ email: contact.email }, { phone: contact.phone }],
          },
          transaction,
        });

        if (existingGuest) {
          errors.push(
            `Contact ${i + 1}: Guest with email "${contact.email}" or phone "${contact.phone}" already exists`
          );
          continue;
        }

        // Create new guest
        const newGuest = await ProjectGuest.create(
          {
            project_id: id,
            name: contact.name,
            email: contact.email || "",
            phone: contact.phone || "",
            family_members: contact.family_members || 0,
            expected_members: contact.expected_members || 0,
            extra_info: contact.extra_info || { description: "" },
            created_by: userId,
            updated_by: userId,
          },
          { transaction }
        );

        // Add to imported guests list
        importedGuests.push(newGuest);

        // Log the guest creation
        await ProjectGuestLog.create(
          {
            project_id: id,
            guest_id: newGuest.id,
            action: "created",
            details: {
              name: newGuest.name,
              email: newGuest.email,
              phone: newGuest.phone,
            },
            created_by: userId,
          },
          { transaction }
        );
      } catch (error) {
        logger.error(`Error importing contact ${i + 1}:`, error);
        errors.push(`Contact ${i + 1}: ${error.message}`);
      }
    }

    // Commit transaction
    await transaction.commit();

    return res.status(OK).json({
      message: `Successfully imported ${importedGuests.length} guests${errors.length > 0 ? ` with ${errors.length} errors` : ""}`,
      data: importedGuests,
      errors: errors.length > 0 ? errors : undefined,
      success: true,
      code: OK,
    });
  } catch (error) {
    // Rollback transaction on error
    await transaction.rollback();
    logger.error(error);
    return next(error);
  }
};
