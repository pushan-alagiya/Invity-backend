"use strict";

const { Permission } = require("../models");

/**
 * Permission utility functions for managing resource-action based permissions
 */
class PermissionUtils {
  /**
   * Check if a user has a specific permission
   * @param {Array} userPermissions - Array of permission objects with resource and action
   * @param {string} resource - The resource to check
   * @param {string} action - The action to check
   * @returns {boolean} - True if user has permission
   */
  static hasPermission(userPermissions, resource, action) {
    return userPermissions.some(
      (permission) =>
        permission.resource === resource && permission.action === action
    );
  }

  /**
   * Check if a user has any of the specified permissions
   * @param {Array} userPermissions - Array of permission objects
   * @param {Array} requiredPermissions - Array of {resource, action} objects
   * @returns {boolean} - True if user has at least one of the permissions
   */
  static hasAnyPermission(userPermissions, requiredPermissions) {
    return requiredPermissions.some(({ resource, action }) =>
      this.hasPermission(userPermissions, resource, action)
    );
  }

  /**
   * Check if a user has all of the specified permissions
   * @param {Array} userPermissions - Array of permission objects
   * @param {Array} requiredPermissions - Array of {resource, action} objects
   * @returns {boolean} - True if user has all permissions
   */
  static hasAllPermissions(userPermissions, requiredPermissions) {
    return requiredPermissions.every(({ resource, action }) =>
      this.hasPermission(userPermissions, resource, action)
    );
  }

  /**
   * Get all permissions for a specific resource
   * @param {Array} userPermissions - Array of permission objects
   * @param {string} resource - The resource to filter by
   * @returns {Array} - Array of permission objects for the resource
   */
  static getPermissionsForResource(userPermissions, resource) {
    return userPermissions.filter(
      (permission) => permission.resource === resource
    );
  }

  /**
   * Get all unique resources from user permissions
   * @param {Array} userPermissions - Array of permission objects
   * @returns {Array} - Array of unique resource names
   */
  static getUniqueResources(userPermissions) {
    return [
      ...new Set(userPermissions.map((permission) => permission.resource)),
    ];
  }

  /**
   * Create a permission key string (resource:action)
   * @param {string} resource - The resource name
   * @param {string} action - The action name
   * @returns {string} - Permission key in format "resource:action"
   */
  static createPermissionKey(resource, action) {
    return `${resource}:${action}`;
  }

  /**
   * Parse a permission key string back to resource and action
   * @param {string} permissionKey - Permission key in format "resource:action"
   * @returns {Object} - Object with resource and action properties
   */
  static parsePermissionKey(permissionKey) {
    const [resource, action] = permissionKey.split(":");
    return { resource, action };
  }

  /**
   * Get all available permissions from database
   * @returns {Promise<Array>} - Array of all permission objects
   */
  static async getAllPermissions() {
    return await Permission.findAll({
      order: [
        ["resource", "ASC"],
        ["action", "ASC"],
      ],
    });
  }

  /**
   * Get permissions grouped by resource
   * @param {Array} permissions - Array of permission objects
   * @returns {Object} - Object with resources as keys and arrays of actions as values
   */
  static groupPermissionsByResource(permissions) {
    return permissions.reduce((grouped, permission) => {
      if (!grouped[permission.resource]) {
        grouped[permission.resource] = [];
      }
      grouped[permission.resource].push(permission.action);
      return grouped;
    }, {});
  }

  /**
   * Common permission patterns
   */
  static get CommonActions() {
    return {
      CREATE: "create",
      READ: "read",
      UPDATE: "update",
      DELETE: "delete",
    };
  }

  /**
   * Common resource types
   */
  static get CommonResources() {
    return {
      USER: "user",
      EVENT: "event",
      INVITATION: "invitation",
      PHOTO: "photo",
      GUEST: "guest",
      VENDOR: "vendor",
      PROJECT: "project",
      PAYMENT: "payment",
      SETTING: "setting",
      ROLE: "role",
      PERMISSION: "permission",
    };
  }

  /**
   * Predefined permission sets for common roles
   */
  static get PermissionSets() {
    return {
      ADMIN: [
        { resource: "user", action: "create" },
        { resource: "user", action: "read" },
        { resource: "user", action: "update" },
        { resource: "user", action: "delete" },
        { resource: "event", action: "create" },
        { resource: "event", action: "read" },
        { resource: "event", action: "update" },
        { resource: "event", action: "delete" },
        { resource: "invitation", action: "create" },
        { resource: "invitation", action: "read" },
        { resource: "invitation", action: "update" },
        { resource: "invitation", action: "delete" },
        { resource: "photo", action: "create" },
        { resource: "photo", action: "read" },
        { resource: "photo", action: "update" },
        { resource: "photo", action: "delete" },
        { resource: "guest", action: "create" },
        { resource: "guest", action: "read" },
        { resource: "guest", action: "update" },
        { resource: "guest", action: "delete" },
        { resource: "vendor", action: "create" },
        { resource: "vendor", action: "read" },
        { resource: "vendor", action: "update" },
        { resource: "vendor", action: "delete" },
        { resource: "project", action: "create" },
        { resource: "project", action: "read" },
        { resource: "project", action: "update" },
        { resource: "project", action: "delete" },
        { resource: "payment", action: "create" },
        { resource: "payment", action: "read" },
        { resource: "payment", action: "update" },
        { resource: "payment", action: "delete" },
        { resource: "setting", action: "read" },
        { resource: "setting", action: "update" },
        { resource: "role", action: "create" },
        { resource: "role", action: "read" },
        { resource: "role", action: "update" },
        { resource: "role", action: "delete" },
        { resource: "permission", action: "create" },
        { resource: "permission", action: "read" },
        { resource: "permission", action: "update" },
        { resource: "permission", action: "delete" },
      ],
      EVENT_MANAGER: [
        { resource: "event", action: "create" },
        { resource: "event", action: "read" },
        { resource: "event", action: "update" },
        { resource: "event", action: "delete" },
        { resource: "invitation", action: "create" },
        { resource: "invitation", action: "read" },
        { resource: "invitation", action: "update" },
        { resource: "invitation", action: "delete" },
        { resource: "guest", action: "create" },
        { resource: "guest", action: "read" },
        { resource: "guest", action: "update" },
        { resource: "guest", action: "delete" },
        { resource: "vendor", action: "create" },
        { resource: "vendor", action: "read" },
        { resource: "vendor", action: "update" },
        { resource: "vendor", action: "delete" },
        { resource: "photo", action: "create" },
        { resource: "photo", action: "read" },
        { resource: "photo", action: "update" },
        { resource: "photo", action: "delete" },
      ],
      GUEST: [
        { resource: "event", action: "read" },
        { resource: "invitation", action: "read" },
        { resource: "photo", action: "read" },
        { resource: "guest", action: "read" },
        { resource: "vendor", action: "read" },
      ],
      VENDOR: [
        { resource: "event", action: "read" },
        { resource: "vendor", action: "read" },
        { resource: "vendor", action: "update" },
        { resource: "guest", action: "read" },
      ],
    };
  }
}

module.exports = PermissionUtils;
