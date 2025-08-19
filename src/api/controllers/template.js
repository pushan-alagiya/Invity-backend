const { sequelize } = require("../../models");
const { Op } = require("sequelize");

const { Template, Project, Event, User } = require("../../models");

const {
  OK,
  BAD_REQUEST,
  NOT_FOUND,
  RECORD_CREATED,
  RECORD_UPDATED,
  RECORD_DELETED,
  NO_RECORD_FOUND,
  NOT_ACCESS,
} = require("../../helpers/constants");

const { ErrorHandler } = require("../../helpers/errorHandler");
const APIError = require("../../helpers/apiError");
const logger = require("../../config/logger");
const ProjectPermissionUtils = require("../../utils/projectPermissionUtils");

// Create a new template
exports.createTemplate = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      project_id,
      event_id,
      name,
      template_data,
      is_default = false,
    } = req.body;
    const userId = req?.user?.id;

    // Validate required fields
    if (!project_id || !event_id || !name || !template_data) {
      const ApiError = new APIError(
        "Missing required fields",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if project exists
    const project = await Project.findOne({
      where: { id: project_id },
      transaction,
    });

    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if event exists and belongs to the project
    const event = await Event.findOne({
      where: {
        id: event_id,
        project_id: project_id,
      },
      transaction,
    });

    if (!event) {
      const ApiError = new APIError(
        "Event not found or does not belong to the project",
        null,
        NOT_FOUND
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Create template
    const template = await Template.create(
      {
        project_id,
        event_id,
        name,
        template_data,
        is_default,
        created_by: userId,
        updated_by: userId,
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_CREATED,
      data: template,
      success: true,
      code: OK,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(error);
    return next(error);
  }
};

// Get all templates for an event
exports.getEventTemplates = async (req, res, next) => {
  try {
    const { event_id } = req.params;
    const userId = req?.user?.id;

    // Check if event exists
    const event = await Event.findOne({
      where: { id: event_id },
    });

    if (!event) {
      const ApiError = new APIError("Event not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      event.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get templates
    const templates = await Template.findAll({
      where: {
        event_id,
        deleted_at: null,
      },
      include: [
        {
          model: User,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
        {
          model: User,
          as: "updater",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [
        ["is_default", "DESC"],
        ["created_at", "DESC"],
      ],
    });

    return res.status(OK).json({
      message: "Templates retrieved successfully",
      data: templates,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Get a specific template
exports.getTemplate = async (req, res, next) => {
  try {
    const { template_id } = req.params;
    const userId = req?.user?.id;

    const template = await Template.findOne({
      where: {
        id: template_id,
        deleted_at: null,
      },
      include: [
        {
          model: Project,
          as: "project",
          attributes: ["id", "name"],
        },
        {
          model: Event,
          as: "event",
          attributes: ["id", "name"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
        {
          model: User,
          as: "updater",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!template) {
      const ApiError = new APIError("Template not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      template.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    return res.status(OK).json({
      message: "Template retrieved successfully",
      data: template,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Update a template
exports.updateTemplate = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { template_id } = req.params;
    const { name, template_data, status, is_default } = req.body;
    const userId = req?.user?.id;

    const template = await Template.findOne({
      where: {
        id: template_id,
        deleted_at: null,
      },
      transaction,
    });

    if (!template) {
      const ApiError = new APIError("Template not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      template.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update template
    const updateData = {
      updated_by: userId,
    };

    if (name !== undefined) updateData.name = name;
    if (template_data !== undefined) updateData.template_data = template_data;
    if (status !== undefined) updateData.status = status;
    if (is_default !== undefined) updateData.is_default = is_default;

    await template.update(updateData, { transaction });

    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_UPDATED,
      data: template,
      success: true,
      code: OK,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(error);
    return next(error);
  }
};

// Delete a template
exports.deleteTemplate = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { template_id } = req.params;
    const userId = req?.user?.id;

    const template = await Template.findOne({
      where: {
        id: template_id,
        deleted_at: null,
      },
      transaction,
    });

    if (!template) {
      const ApiError = new APIError("Template not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      template.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Soft delete the template
    await template.destroy({ transaction });

    await transaction.commit();

    return res.status(OK).json({
      message: RECORD_DELETED,
      success: true,
      code: OK,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(error);
    return next(error);
  }
};

// Get recent 3 templates for a project
exports.getRecentProjectTemplates = async (req, res, next) => {
  try {
    const { project_id } = req.params;
    const userId = req?.user?.id;

    // Check if project exists
    const project = await Project.findOne({
      where: { id: project_id },
    });

    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get recent 3 templates for the project
    const templates = await Template.findAll({
      where: {
        project_id,
        deleted_at: null,
      },
      include: [
        {
          model: Event,
          as: "event",
          attributes: ["id", "name"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["created_at", "DESC"]],
      limit: 3,
    });

    return res.status(OK).json({
      message: "Recent project templates retrieved successfully",
      data: templates,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Set template as default
exports.setDefaultTemplate = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { template_id } = req.params;
    const userId = req?.user?.id;

    console.log("Setting template as default:", { template_id, userId });

    const template = await Template.findOne({
      where: {
        id: template_id,
        deleted_at: null,
      },
      transaction,
    });

    if (!template) {
      const ApiError = new APIError("Template not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    console.log("Found template:", {
      id: template.id,
      name: template.name,
      event_id: template.event_id,
      is_default: template.is_default,
    });

    // If this template is already the default, no need to do anything
    if (template.is_default) {
      console.log("Template is already the default, no action needed");
      return res.status(OK).json({
        message: "Template is already the default",
        data: template,
        success: true,
        code: OK,
      });
    }

    // Check user permissions for the project
    const hasAccess = await ProjectPermissionUtils.canManageProject(
      userId,
      template.project_id
    );

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // ALWAYS unset any existing default templates for this event first
    // This ensures we don't violate the unique constraint
    console.log(
      "Unsetting ALL existing default templates for event:",
      template.event_id
    );

    // First, find and unset any existing default templates for this event
    const existingDefaults = await Template.findAll({
      where: {
        event_id: template.event_id,
        is_default: true,
        deleted_at: null,
      },
      transaction,
    });

    console.log(
      "Found existing defaults:",
      existingDefaults.map((t) => ({ id: t.id, name: t.name }))
    );

    // Unset each existing default individually to avoid constraint issues
    for (const existingDefault of existingDefaults) {
      await existingDefault.update({ is_default: false }, { transaction });
    }

    // Now set this template as default
    console.log("Setting template as default:", template.id);
    await template.update(
      {
        is_default: true,
        updated_by: userId,
      },
      { transaction }
    );

    console.log("Template updated successfully");

    await transaction.commit();

    return res.status(OK).json({
      message: "Template set as default successfully",
      data: template,
      success: true,
      code: OK,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error in setDefaultTemplate:", error);
    logger.error(error);
    return next(error);
  }
};
