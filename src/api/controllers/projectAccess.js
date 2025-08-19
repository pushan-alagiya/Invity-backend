"use strict";

const { User, Project } = require("../../models");
const { APIError } = require("../../helpers/apiError");
const { ErrorHandler } = require("../../helpers/errorHandler");
const {
  BAD_REQUEST,
  OK,
  CREATED,
  NOT_FOUND,
  FORBIDDEN,
} = require("../../helpers/constants");
const crypto = require("crypto");

// Temporary in-memory storage for project access (will be replaced with database)
const projectAccessStore = new Map();

// Temporary in-memory storage for access links (will be replaced with database)
const accessLinksStore = new Map();

/**
 * Generate access link for a project
 */
exports.generateAccessLink = async (req, res, next) => {
  try {
    const { project_id, permission_level, send_email, user_email } = req.body;
    const createdBy = req.user.id;

    // Validate required fields
    if (!project_id || !permission_level) {
      const ApiError = new APIError(
        "Project ID and permission level are required",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user creating the link is the project owner or has admin role
    if (project.owner !== createdBy) {
      const ApiError = new APIError(
        "You don't have permission to generate access links for this project",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Generate unique access code
    const accessCode = crypto.randomBytes(16).toString("hex");

    // Set expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Store access link in memory
    const linkId = crypto.randomUUID();
    const accessLink = {
      id: linkId,
      project_id: project_id,
      permission_level: permission_level,
      created_by: createdBy,
      created_at: new Date(),
      expires_at: expiresAt,
      is_active: true,
      access_code: accessCode,
    };

    accessLinksStore.set(linkId, accessLink);

    // TODO: Send email notification if send_email is true and user_email is provided
    if (send_email && user_email) {
      // Implement email sending logic here
      console.log(`Email notification would be sent to: ${user_email}`);
    }

    return res.status(CREATED).json({
      success: true,
      message: "Access link generated successfully",
      data: {
        id: linkId,
        access_code: accessCode,
        permission_level: permission_level,
        expires_at: expiresAt,
        project_name: project.name,
      },
      code: CREATED,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Get all access links for a project
 */
exports.getAccessLinks = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const requestingUser = req.user.id;

    // Check if project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user requesting links is the project owner or has admin role
    if (project.owner !== requestingUser) {
      const ApiError = new APIError(
        "You don't have permission to view access links for this project",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Get all access links for this project
    const projectLinks = [];
    for (const [linkId, link] of accessLinksStore.entries()) {
      if (link.project_id == projectId) {
        projectLinks.push({
          id: linkId,
          project_id: link.project_id,
          permission_level: link.permission_level,
          created_by: link.created_by,
          created_at: link.created_at,
          expires_at: link.expires_at,
          is_active: link.is_active,
          access_code: link.access_code,
        });
      }
    }

    return res.status(OK).json({
      success: true,
      message: "Access links retrieved successfully",
      data: projectLinks,
      code: OK,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Revoke access link
 */
exports.revokeAccessLink = async (req, res, next) => {
  try {
    const { linkId } = req.params;
    const revokedBy = req.user.id;

    console.log("Revoking access link:", { linkId, revokedBy });

    // Check if link exists
    const link = accessLinksStore.get(linkId);
    if (!link) {
      console.log("Link not found in store:", linkId);
      const ApiError = new APIError("Access link not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    console.log("Found link:", link);

    // Check if project exists
    const project = await Project.findByPk(link.project_id);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user revoking the link is the project owner or the link creator
    if (project.owner !== revokedBy && link.created_by !== revokedBy) {
      console.log("Permission denied:", {
        projectOwner: project.owner,
        linkCreator: link.created_by,
        revokedBy,
      });
      const ApiError = new APIError(
        "You don't have permission to revoke this access link",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Remove link from memory
    accessLinksStore.delete(linkId);
    console.log("Link revoked successfully:", linkId);

    return res.status(OK).json({
      success: true,
      message: "Access link revoked successfully",
      code: OK,
    });
  } catch (error) {
    console.error("Error in revokeAccessLink:", error);
    return next(error);
  }
};

/**
 * Grant project access to a user
 */
exports.grantProjectAccess = async (req, res, next) => {
  try {
    const { project_id, user_email, permission_level } = req.body;
    const grantedBy = req.user.id;

    // Validate required fields
    if (!project_id || !user_email || !permission_level) {
      const ApiError = new APIError(
        "Missing required fields",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if user exists by email
    const user = await User.findOne({ where: { email: user_email } });
    if (!user) {
      const ApiError = new APIError("User not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user granting access is the project owner or has admin role
    if (project.owner !== grantedBy) {
      const ApiError = new APIError(
        "You don't have permission to manage project members",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Store access in memory
    const accessKey = `${project_id}-${user.id}`;
    projectAccessStore.set(accessKey, {
      id: crypto.randomUUID(),
      user_id: user.id,
      project_id: project_id,
      permission_level: permission_level,
      granted_by: grantedBy,
      granted_at: new Date(),
    });

    return res.status(CREATED).json({
      success: true,
      message: "Project access granted successfully",
      data: {
        id: accessKey,
        user_id: user.id,
        project_id: project_id,
        permission_level: permission_level,
        permission_name: getPermissionName(permission_level),
        granted_at: new Date(),
      },
      code: CREATED,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Revoke project access from a user
 */
exports.revokeProjectAccess = async (req, res, next) => {
  try {
    const { projectId, userId } = req.params;
    const revokedBy = req.user.id;

    // Check if project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user revoking access is the project owner
    if (project.owner !== revokedBy) {
      const ApiError = new APIError(
        "You don't have permission to manage project members",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Remove access from memory
    const accessKey = `${projectId}-${userId}`;
    projectAccessStore.delete(accessKey);

    return res.status(OK).json({
      success: true,
      message: "Project access revoked successfully",
      code: OK,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Update project access permission level
 */
exports.updateProjectAccess = async (req, res, next) => {
  try {
    const { project_id, user_id, permission_level } = req.body;
    const updatedBy = req.user.id;

    // Validate required fields
    if (!project_id || !user_id || !permission_level) {
      const ApiError = new APIError(
        "Project ID, user ID, and permission level are required",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if the user updating access is the project owner
    if (project.owner !== updatedBy) {
      const ApiError = new APIError(
        "You don't have permission to manage project members",
        null,
        FORBIDDEN
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Update access in memory
    const accessKey = `${project_id}-${user_id}`;
    const existingAccess = projectAccessStore.get(accessKey);

    if (existingAccess) {
      existingAccess.permission_level = permission_level;
      existingAccess.updated_at = new Date();
      projectAccessStore.set(accessKey, existingAccess);
    }

    return res.status(OK).json({
      success: true,
      message: "Project access updated successfully",
      data: {
        user_id: user_id,
        project_id: project_id,
        permission_level: permission_level,
        permission_name: getPermissionName(permission_level),
      },
      code: OK,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Get all users with access to a project
 */
exports.getProjectUsers = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const requestingUser = req.user.id;

    // Check if project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if user has access to the project
    if (project.owner !== requestingUser) {
      const accessKey = `${projectId}-${requestingUser}`;
      const userAccess = projectAccessStore.get(accessKey);
      if (!userAccess) {
        const ApiError = new APIError(
          "You don't have permission to view this project",
          null,
          FORBIDDEN
        );
        return ErrorHandler(ApiError, req, res, next);
      }
    }

    // Get all users with access to this project
    const projectUsers = [];
    for (const [key, access] of projectAccessStore.entries()) {
      if (key.startsWith(`${projectId}-`)) {
        const user = await User.findByPk(access.user_id);
        if (user) {
          projectUsers.push({
            id: access.id || crypto.randomUUID(),
            user_id: access.user_id,
            project_id: access.project_id,
            permission_level: access.permission_level,
            granted_by: access.granted_by,
            granted_at: access.granted_at,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
          });
        }
      }
    }

    return res.status(OK).json({
      success: true,
      message: "Project users retrieved successfully",
      data: projectUsers,
      code: OK,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Get current user's access level for a project
 */
exports.getMyProjectAccess = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    console.log("Getting my project access:", { projectId, userId });

    // Check if project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    console.log("Project found:", {
      projectId: project.id,
      owner: project.owner,
    });

    // Check if user owns the project
    const isOwner = project.owner === userId;

    let accessLevel = 0;
    let permissionName = "No Access";
    let grantedAt = null;

    if (isOwner) {
      accessLevel = 7; // Owner level
      permissionName = "OWNER";
      grantedAt = project.created_at; // Owner access granted when project was created
      console.log("User is owner:", { accessLevel, permissionName });
    } else {
      // Check for granted access
      const accessKey = `${projectId}-${userId}`;
      const access = projectAccessStore.get(accessKey);
      console.log("Checking access store:", { accessKey, access });
      if (access) {
        accessLevel = access.permission_level;
        permissionName = getPermissionName(accessLevel);
        grantedAt = access.granted_at;
        console.log("Found access:", { accessLevel, permissionName });
      } else {
        console.log("No access found for user");
      }
    }

    const response = {
      success: true,
      message: "Project access retrieved successfully",
      data: {
        user_id: userId,
        project_id: projectId,
        permission_level: accessLevel,
        permission_name: permissionName,
        is_owner: isOwner,
        granted_at: grantedAt,
      },
      code: OK,
    };

    console.log("Sending response:", response);
    return res.status(OK).json(response);
  } catch (error) {
    console.error("Error in getMyProjectAccess:", error);
    return next(error);
  }
};

/**
 * Join project via access link
 */
exports.joinProjectViaLink = async (req, res, next) => {
  try {
    const { accessCode } = req.params;
    const userId = req.user.id;

    // Find the access link by access code
    let targetLink = null;
    for (const [linkId, link] of accessLinksStore.entries()) {
      if (link.access_code === accessCode) {
        targetLink = { ...link, id: linkId };
        break;
      }
    }

    if (!targetLink) {
      const ApiError = new APIError(
        "Invalid or expired access link",
        null,
        NOT_FOUND
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if link is expired
    if (new Date() > new Date(targetLink.expires_at)) {
      const ApiError = new APIError(
        "Access link has expired",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if link is active
    if (!targetLink.is_active) {
      const ApiError = new APIError(
        "Access link has been revoked",
        null,
        BAD_REQUEST
      );
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if project exists
    const project = await Project.findByPk(targetLink.project_id);
    if (!project) {
      const ApiError = new APIError("Project not found", null, NOT_FOUND);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Check if user already has access to this project
    const accessKey = `${targetLink.project_id}-${userId}`;
    const existingAccess = projectAccessStore.get(accessKey);

    if (existingAccess) {
      // Update existing access with new permission level if it's higher
      if (targetLink.permission_level > existingAccess.permission_level) {
        existingAccess.permission_level = targetLink.permission_level;
        existingAccess.updated_at = new Date();
        projectAccessStore.set(accessKey, existingAccess);
      }
    } else {
      // Grant new access
      projectAccessStore.set(accessKey, {
        id: crypto.randomUUID(),
        user_id: userId,
        project_id: targetLink.project_id,
        permission_level: targetLink.permission_level,
        granted_by: targetLink.created_by,
        granted_at: new Date(),
      });
    }

    // Deactivate the link after use (optional - you can remove this if you want links to be reusable)
    targetLink.is_active = false;
    accessLinksStore.set(targetLink.id, targetLink);

    return res.status(OK).json({
      success: true,
      message: "Successfully joined project",
      data: {
        project_id: targetLink.project_id,
        project_name: project.name,
        permission_level: targetLink.permission_level,
        permission_name: getPermissionName(targetLink.permission_level),
      },
      code: OK,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Helper function to get permission name
 */
function getPermissionName(level) {
  switch (level) {
    case 1:
      return "READ";
    case 2:
      return "WRITE";
    case 3:
      return "EDIT";
    case 4:
      return "ADD_MEMBER";
    case 5:
      return "DELETE";
    case 6:
      return "MANAGE_ROLES";
    case 7:
      return "OWNER";
    default:
      return "UNKNOWN";
  }
}
