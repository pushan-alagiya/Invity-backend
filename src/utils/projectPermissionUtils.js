"use strict";

const { User, Role, Project, ProjectAccess } = require("../models");

/**
 * Project-specific permission utility functions
 * Enhanced version that works with simplified permissions
 */
class ProjectPermissionUtils {
  /**
   * Project permission levels
   */
  static PERMISSION_LEVELS = {
    READ: 1, // Can view project and basic info
    WRITE: 2, // Can edit project details
    EDIT: 3, // Can edit events and content
    ADD_MEMBER: 4, // Can add/remove team members
    DELETE: 5, // Can delete project
    MANAGE_ROLES: 6, // Can manage roles and permissions
    OWNER: 7, // Full owner access
  };

  /**
   * Get user's permission level for a project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<number>} - Permission level (0 = no access, 1-7 = access levels, 7 = owner)
   */
  static async getUserProjectPermissionLevel(userId, projectId) {
    try {
      // First check if user owns the project
      const project = await Project.findOne({
        where: { id: projectId, owner: userId },
      });

      if (project) {
        return this.PERMISSION_LEVELS.OWNER; // Project owner has full access
      }

      // Get user's roles
      const user = await User.findByPk(userId, {
        include: [
          {
            model: Role,
            as: "roles",
          },
        ],
      });

      if (!user || !user.roles) {
        return 0;
      }

      // Check if user has ADMIN role (admin can access all projects)
      const isAdmin = user.roles.some((role) => role.role_name === "ADMIN");
      if (isAdmin) {
        return this.PERMISSION_LEVELS.OWNER; // Admin has owner-level access
      }

      // Check database for explicit project access
      const projectAccess = await ProjectAccess.findOne({
        where: {
          user_id: userId,
          project_id: projectId,
        },
      });

      if (projectAccess) {
        return projectAccess.permission_level;
      }

      return 0; // No access
    } catch (error) {
      console.error("Error getting user project permission level:", error);
      return 0;
    }
  }

  /**
   * Check if a user has access to a specific project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @param {string} action - The action to check (read, write, edit, delete, manage)
   * @param {number} minLevel - Minimum permission level required (default based on action)
   * @returns {Promise<boolean>} - True if user has access
   */
  static async hasProjectAccess(userId, projectId, action = "read", minLevel = null) {
    try {
      // Determine minimum permission level based on action
      if (minLevel === null) {
        switch (action.toLowerCase()) {
          case "read":
            minLevel = this.PERMISSION_LEVELS.READ;
            break;
          case "write":
            minLevel = this.PERMISSION_LEVELS.WRITE;
            break;
          case "edit":
            minLevel = this.PERMISSION_LEVELS.EDIT;
            break;
          case "add_member":
            minLevel = this.PERMISSION_LEVELS.ADD_MEMBER;
            break;
          case "delete":
            minLevel = this.PERMISSION_LEVELS.DELETE;
            break;
          case "manage":
          case "manage_roles":
            minLevel = this.PERMISSION_LEVELS.MANAGE_ROLES;
            break;
          default:
            minLevel = this.PERMISSION_LEVELS.READ;
        }
      }

      const userLevel = await this.getUserProjectPermissionLevel(userId, projectId);
      return userLevel >= minLevel;
    } catch (error) {
      console.error("Error checking project access:", error);
      return false;
    }
  }

  /**
   * Check if a user can read a project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<boolean>} - True if user can read the project
   */
  static async canReadProject(userId, projectId) {
    return await this.hasProjectAccess(userId, projectId, "read");
  }

  /**
   * Check if a user can edit a project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<boolean>} - True if user can edit the project
   */
  static async canEditProject(userId, projectId) {
    return await this.hasProjectAccess(userId, projectId, "edit");
  }

  /**
   * Check if a user can delete a project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<boolean>} - True if user can delete the project
   */
  static async canDeleteProject(userId, projectId) {
    return await this.hasProjectAccess(userId, projectId, "delete");
  }

  /**
   * Check if a user can manage project members
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<boolean>} - True if user can manage members
   */
  static async canManageMembers(userId, projectId) {
    return await this.hasProjectAccess(userId, projectId, "add_member");
  }

  /**
   * Check if a user can manage a project (general management access)
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @returns {Promise<boolean>} - True if user can manage the project
   */
  static async canManageProject(userId, projectId) {
    console.log("Checking canManageProject:", { userId, projectId });
    const result = await this.hasProjectAccess(userId, projectId, "manage");
    console.log("canManageProject result:", result);
    return result;
  }

  /**
   * Check if a user can create projects
   * @param {number} userId - The user ID
   * @returns {Promise<boolean>} - True if user can create projects
   */
  static async canCreateProject(userId) {
    try {
      const user = await User.findByPk(userId, {
        include: [
          {
            model: Role,
            as: "roles",
          },
        ],
      });

      if (!user || !user.roles) {
        return false;
      }

      // Check if user has ADMIN role or USER role (both can create projects)
      return user.roles.some(
        (role) =>
          role.role_name === "ADMIN" ||
          role.role_name === "USER" ||
          role.role_name === "MODERATOR" ||
          role.role_name === "EDITOR"
      );
    } catch (error) {
      console.error("Error checking project create permission:", error);
      return false;
    }
  }

  /**
   * Get all projects a user has access to
   * @param {number} userId - The user ID
   * @returns {Promise<Array>} - Array of project IDs the user can access
   */
  static async getUserAccessibleProjects(userId) {
    try {
      // Get user's roles
      const user = await User.findByPk(userId, {
        include: [
          {
            model: Role,
            as: "roles",
          },
        ],
      });

      if (!user || !user.roles) {
        return [];
      }

      // Check if user has ADMIN role (can see all projects)
      const isAdmin = user.roles.some((role) => role.role_name === "ADMIN");
      if (isAdmin) {
        const allProjects = await Project.findAll({
          attributes: ["id"],
          raw: true,
        });
        return allProjects.map((p) => p.id);
      }

      // Get projects user owns
      const ownedProjects = await Project.findAll({
        where: { owner: userId },
        attributes: ["id"],
        raw: true,
      });

      // Get projects user has been granted access to via project_access table
      const grantedAccess = await ProjectAccess.findAll({
        where: { user_id: userId },
        attributes: ["project_id"],
        raw: true,
      });

      // Combine owned projects and granted access projects
      const projectIds = new Set([
        ...ownedProjects.map((p) => p.id),
        ...grantedAccess.map((a) => a.project_id),
      ]);

      return Array.from(projectIds);
    } catch (error) {
      console.error("Error getting user accessible projects:", error);
      return [];
    }
  }
}

module.exports = ProjectPermissionUtils;
