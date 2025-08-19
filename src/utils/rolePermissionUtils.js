"use strict";

const { Role, Permission, RolePermission } = require("../models");
const PermissionUtils = require("./permissionUtils");

/**
 * Role Permission utility functions for managing role-based permissions
 */
class RolePermissionUtils {
  /**
   * Get all permissions for a specific role
   * @param {number} roleId - The role ID
   * @returns {Promise<Array>} - Array of permission objects
   */
  static async getRolePermissions(roleId) {
    const role = await Role.findByPk(roleId, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] }, // Exclude junction table attributes
        },
      ],
    });

    return role ? role.permissions : [];
  }

  /**
   * Get all roles with their permissions
   * @returns {Promise<Array>} - Array of role objects with permissions
   */
  static async getAllRolesWithPermissions() {
    return await Role.findAll({
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
      order: [["id", "ASC"]],
    });
  }

  /**
   * Assign permissions to a role
   * @param {number} roleId - The role ID
   * @param {Array} permissions - Array of {resource, action} objects
   * @returns {Promise<Array>} - Array of created role-permission associations
   */
  static async assignPermissionsToRole(roleId, permissions) {
    const role = await Role.findByPk(roleId);
    if (!role) {
      throw new Error(`Role with ID ${roleId} not found`);
    }

    const permissionIds = [];
    for (const { resource, action } of permissions) {
      const permission = await Permission.findOne({
        where: { resource, action },
      });
      if (permission) {
        permissionIds.push(permission.id);
      } else {
        console.warn(`Permission not found: ${resource}:${action}`);
      }
    }

    // Remove existing permissions and add new ones
    await role.setPermissions(permissionIds);

    return await this.getRolePermissions(roleId);
  }

  /**
   * Add permissions to a role (without removing existing ones)
   * @param {number} roleId - The role ID
   * @param {Array} permissions - Array of {resource, action} objects
   * @returns {Promise<Array>} - Array of updated role permissions
   */
  static async addPermissionsToRole(roleId, permissions) {
    const role = await Role.findByPk(roleId);
    if (!role) {
      throw new Error(`Role with ID ${roleId} not found`);
    }

    const permissionIds = [];
    for (const { resource, action } of permissions) {
      const permission = await Permission.findOne({
        where: { resource, action },
      });
      if (permission) {
        permissionIds.push(permission.id);
      } else {
        console.warn(`Permission not found: ${resource}:${action}`);
      }
    }

    // Add new permissions to existing ones
    await role.addPermissions(permissionIds);

    return await this.getRolePermissions(roleId);
  }

  /**
   * Remove permissions from a role
   * @param {number} roleId - The role ID
   * @param {Array} permissions - Array of {resource, action} objects
   * @returns {Promise<Array>} - Array of updated role permissions
   */
  static async removePermissionsFromRole(roleId, permissions) {
    const role = await Role.findByPk(roleId);
    if (!role) {
      throw new Error(`Role with ID ${roleId} not found`);
    }

    const permissionIds = [];
    for (const { resource, action } of permissions) {
      const permission = await Permission.findOne({
        where: { resource, action },
      });
      if (permission) {
        permissionIds.push(permission.id);
      } else {
        console.warn(`Permission not found: ${resource}:${action}`);
      }
    }

    // Remove specified permissions
    await role.removePermissions(permissionIds);

    return await this.getRolePermissions(roleId);
  }

  /**
   * Check if a role has a specific permission
   * @param {number} roleId - The role ID
   * @param {string} resource - The resource to check
   * @param {string} action - The action to check
   * @returns {Promise<boolean>} - True if role has permission
   */
  static async roleHasPermission(roleId, resource, action) {
    const permissions = await this.getRolePermissions(roleId);
    return PermissionUtils.hasPermission(permissions, resource, action);
  }

  /**
   * Get all users with a specific role and their permissions
   * @param {number} roleId - The role ID
   * @returns {Promise<Array>} - Array of user objects with permissions
   */
  static async getUsersWithRole(roleId) {
    const role = await Role.findByPk(roleId, {
      include: [
        {
          model: require("../models").User,
          as: "users",
          through: { attributes: [] },
        },
      ],
    });

    return role ? role.users : [];
  }

  /**
   * Get permissions grouped by resource for a role
   * @param {number} roleId - The role ID
   * @returns {Promise<Object>} - Object with resources as keys and arrays of actions as values
   */
  static async getRolePermissionsGrouped(roleId) {
    const permissions = await this.getRolePermissions(roleId);
    return PermissionUtils.groupPermissionsByResource(permissions);
  }

  /**
   * Create a new role with permissions
   * @param {Object} roleData - Role data (role_name, description, is_premium)
   * @param {Array} permissions - Array of {resource, action} objects
   * @returns {Promise<Object>} - Created role with permissions
   */
  static async createRoleWithPermissions(roleData, permissions) {
    const role = await Role.create(roleData);

    if (permissions && permissions.length > 0) {
      await this.assignPermissionsToRole(role.id, permissions);
    }

    return await Role.findByPk(role.id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
    });
  }

  /**
   * Update role permissions using predefined permission sets
   * @param {number} roleId - The role ID
   * @param {string} permissionSetName - Name of the permission set (ADMIN, USER, etc.)
   * @returns {Promise<Array>} - Updated role permissions
   */
  static async updateRoleWithPermissionSet(roleId, permissionSetName) {
    const permissionSets = PermissionUtils.PermissionSets;
    const permissionSet = permissionSets[permissionSetName];

    if (!permissionSet) {
      throw new Error(`Permission set '${permissionSetName}' not found`);
    }

    return await this.assignPermissionsToRole(roleId, permissionSet);
  }

  /**
   * Get all roles with their permission counts
   * @returns {Promise<Array>} - Array of roles with permission counts
   */
  static async getRolesWithPermissionCounts() {
    const roles = await Role.findAll({
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
    });

    return roles.map((role) => ({
      id: role.id,
      role_name: role.role_name,
      description: role.description,
      is_premium: role.is_premium,
      permission_count: role.permissions.length,
      permissions: role.permissions,
    }));
  }

  /**
   * Bulk assign permissions to multiple roles
   * @param {Object} rolePermissionsMap - Object with role_id as key and permissions array as value
   * @returns {Promise<Object>} - Results of the bulk assignment
   */
  static async bulkAssignRolePermissions(rolePermissionsMap) {
    const results = {};

    for (const [roleId, permissions] of Object.entries(rolePermissionsMap)) {
      try {
        const updatedPermissions = await this.assignPermissionsToRole(
          parseInt(roleId),
          permissions
        );
        results[roleId] = {
          success: true,
          permission_count: updatedPermissions.length,
        };
      } catch (error) {
        results[roleId] = {
          success: false,
          error: error.message,
        };
      }
    }

    return results;
  }
}

module.exports = RolePermissionUtils;
