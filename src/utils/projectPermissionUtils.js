"use strict";

const { User, Role, Project } = require("../models");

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
    OWNER: 10, // Full owner access
  };

  /**
   * Check if a user has access to a specific project
   * @param {number} userId - The user ID
   * @param {number} projectId - The project ID
   * @param {string} action - The action to check (read, write, edit, delete, manage)
   * @returns {Promise<boolean>} - True if user has access
   */
  static async hasProjectAccess(userId, projectId, action = "read") {
    try {
      // First check if user owns the project
      const project = await Project.findOne({
        where: { id: projectId, owner: userId },
      });

      if (project) {
        return true; // Project owner has all permissions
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
        return false;
      }

      // Check if user has ADMIN role (admin can access all projects)
      const isAdmin = user.roles.some((role) => role.role_name === "ADMIN");
      if (isAdmin) {
        return true;
      }

      // For now, with simplified permissions, check if user has USER role
      // This will be enhanced when we implement the project_access table
      const hasProjectAccess = user.roles.some(
        (role) =>
          role.role_name === "USER" ||
          role.role_name === "MODERATOR" ||
          role.role_name === "EDITOR"
      );

      return hasProjectAccess;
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

      // For now, with simplified permissions, assume USER role has access to all projects
      // This will be enhanced when we implement the project_access table
      const hasProjectAccess = user.roles.some(
        (role) =>
          role.role_name === "USER" ||
          role.role_name === "MODERATOR" ||
          role.role_name === "EDITOR"
      );

      if (hasProjectAccess) {
        // User can read all projects
        const allProjects = await Project.findAll({
          attributes: ["id"],
          raw: true,
        });
        return allProjects.map((p) => p.id);
      } else {
        // User can only see their own projects
        return ownedProjects.map((p) => p.id);
      }
    } catch (error) {
      console.error("Error getting user accessible projects:", error);
      return [];
    }
  }
}

module.exports = ProjectPermissionUtils;
