const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");

// ============ Load the models ============

const { sequelize } = require("../../models");
const { Op, fn, col, literal, where } = require("sequelize");

const {
  Project,
  ProjectEventHistory,
  User,
  Role,
  Permission,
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
const ProjectPermissionUtils = require("../../utils/projectPermissionUtils");

// ============ Functions ==============

// ============ Controllers ============

// ============ Project ============

// Create a new project
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, start_date, end_date, cover_image, status } =
      req.body;

    const owner = req?.user?.id;

    // Check if the project owner exists
    const user = await User.findOne({
      where: { id: owner },
      attributes: ["id", "name", "email"],
    });

    if (!user) {
      const ApiError = new APIError(USER_NOT_FOUND, USER_ID_REQUIRED);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if user has permission to create projects
    const canCreate = await ProjectPermissionUtils.canCreateProject(owner);
    if (!canCreate) {
      const ApiError = new APIError(
        NOT_ACCESS,
        "Insufficient permissions to create projects"
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Create the project
    const project = await Project.create({
      name,
      description,
      owner,
      start_date: new Date(start_date),
      end_date: new Date(end_date),
      cover_image,
      status: status || "planning",
    });

    if (!project) {
      const ApiError = new APIError(DUPLICATE_ERROR, DUPLICATE_ERROR);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Log the project creation
    await ProjectEventHistory.create({
      entity_type: "project",
      entity_id: project.id,
      field_name: "project",
      old_value: null,
      new_value: JSON.stringify(project),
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

// Get recent projects
exports.getRecentProjects = async (req, res, next) => {
  try {
    const userId = req?.user?.id;

    // Get accessible projects using the new permission system
    const accessibleProjectIds =
      await ProjectPermissionUtils.getUserAccessibleProjects(userId);

    const projects = await Project.findAndCountAll({
      where: {
        id: accessibleProjectIds.length > 0 ? accessibleProjectIds : [-1], // Use -1 to get no results if no access
      },
      order: [["created_at", "DESC"]],
      attributes: [
        "id",
        "name",
        "description",
        "cover_image",
        "status",
        "start_date",
        "end_date",
      ],
      limit: 5,
    });

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: projects,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Get all projects
exports.getProjects = async (req, res, next) => {
  try {
    const userId = req?.user?.id;

    const filters = useFilter(req.query, Project, []);

    // Get accessible projects using the new permission system
    const accessibleProjectIds =
      await ProjectPermissionUtils.getUserAccessibleProjects(userId);

    // Add project access filter to existing filters
    const projectAccessFilter = {
      id: accessibleProjectIds.length > 0 ? accessibleProjectIds : [-1], // Use -1 to get no results if no access
    };

    const finalFilters = {
      ...filters.where,
      ...projectAccessFilter,
    };

    const projects = await Project.findAndCountAll({
      where: finalFilters,
      order: filters.order,
      attributes: [
        "id",
        "name",
        "description",
        "cover_image",
        "status",
        "start_date",
        "end_date",
        "created_at",
        "updated_at",
      ],
      limit: filters.limit,
      offset: filters.offset,
    });

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: projects,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Update a project
exports.updateProject = async (req, res, next) => {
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

    // Check if the user has access to update the project
    const hasAccess = await ProjectPermissionUtils.canEditProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, NOT_ACCESS);
      return ErrorHandler(ApiError, req, res, next);
    }

    await Project.update(req.body, { where: { id } });

    // Fetch the updated project
    const updatedProject = await Project.findOne({ where: { id } });

    // Log the project update
    await ProjectEventHistory.create({
      entity_type: "project",
      entity_id: id,
      field_name: "project",
      old_value: JSON.stringify(project),
      new_value: JSON.stringify(updatedProject),
      changed_by_user_id: userId,
    });

    return res.status(OK).json({
      message: RECORD_UPDATED,
      data: updatedProject,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};

// Delete a project
exports.deleteProject = async (req, res, next) => {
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

    // Check if the user has access to delete the project
    const hasAccess = await ProjectPermissionUtils.canDeleteProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(NOT_ACCESS, NOT_ACCESS);
      return ErrorHandler(ApiError, req, res, next);
    }

    await Project.destroy({ where: { id } });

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

// Get project details
exports.getProjectDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userId = req?.user?.id;

    // Check if the user has access to the project
    const hasAccess = await ProjectPermissionUtils.canReadProject(userId, id);

    if (!hasAccess) {
      const ApiError = new APIError(400, null, NOT_ACCESS);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the project exists
    const project = await Project.findOne({
      where: { id },
    });

    if (!project) {
      const ApiError = new APIError(RECORDS_FOUND, RECORDS_FOUND, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    return res.status(OK).json({
      message: RECORDS_FOUND,
      data: project,
      success: true,
      code: OK,
    });
  } catch (error) {
    logger.error(error);
    return next(error);
  }
};
