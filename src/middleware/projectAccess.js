"use strict";

const { Project, ProjectAccess } = require("../models");
const { APIError } = require("../helpers/apiError");
const { ErrorHandler } = require("../helpers/errorHandler");
const { FORBIDDEN, NOT_FOUND } = require("../helpers/constants");
const ProjectPermissionUtils = require("../utils/projectPermissionUtils");

/**
 * Middleware to check if user has access to a project
 * @param {string} minPermissionLevel - Minimum permission level required (default: "read")
 * @returns {Function} Express middleware function
 */
const checkProjectAccess = (minPermissionLevel = "read") => {
  return async (req, res, next) => {
    try {
      const userId = req.user?.id;
      const projectId = req.params.projectId || req.params.id || req.body.project_id;

      if (!userId) {
        const ApiError = new APIError(
          "User not authenticated",
          null,
          FORBIDDEN
        );
        return ErrorHandler(ApiError, req, res, next);
      }

      if (!projectId) {
        const ApiError = new APIError(
          "Project ID is required",
          null,
          NOT_FOUND
        );
        return ErrorHandler(ApiError, req, res, next);
      }

      // Check if project exists
      const project = await Project.findByPk(projectId);
      if (!project) {
        const ApiError = new APIError("Project not found", null, NOT_FOUND);
        return ErrorHandler(ApiError, req, res, next);
      }

      // Check if user has required permission level
      const hasAccess = await ProjectPermissionUtils.hasProjectAccess(
        userId,
        projectId,
        minPermissionLevel
      );

      if (!hasAccess) {
        const ApiError = new APIError(
          "You don't have permission to access this project",
          null,
          FORBIDDEN
        );
        return ErrorHandler(ApiError, req, res, next);
      }

      // Attach project and permission level to request for use in controllers
      req.project = project;
      req.userProjectPermission = await ProjectPermissionUtils.getUserProjectPermissionLevel(
        userId,
        projectId
      );

      next();
    } catch (error) {
      return next(error);
    }
  };
};

/**
 * Middleware to check if user is project owner
 */
const checkProjectOwner = checkProjectAccess("manage_roles");

/**
 * Middleware to check if user can edit project
 */
const checkProjectEdit = checkProjectAccess("edit");

/**
 * Middleware to check if user can manage members
 */
const checkProjectManageMembers = checkProjectAccess("add_member");

module.exports = {
  checkProjectAccess,
  checkProjectOwner,
  checkProjectEdit,
  checkProjectManageMembers,
};

