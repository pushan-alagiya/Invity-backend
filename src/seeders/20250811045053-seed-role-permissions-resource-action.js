"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // First, let's get the roles and permissions to map them properly
    const roles = await queryInterface.sequelize.query(
      "SELECT id, role_name FROM roles ORDER BY id",
      { type: Sequelize.QueryTypes.SELECT }
    );

    const permissions = await queryInterface.sequelize.query(
      "SELECT id, resource, action FROM permissions ORDER BY id",
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Create a mapping of resource:action to permission_id for easy lookup
    const permissionMap = {};
    permissions.forEach((permission) => {
      const key = `${permission.resource}:${permission.action}`;
      permissionMap[key] = permission.id;
    });

    // Define role permissions mapping - only using permissions that actually exist
    const rolePermissionsMapping = {
      ADMIN: [
        // User management - full CRUD
        "user:create",
        "user:read",
        "user:update",
        "user:delete",
        // Event management - full CRUD
        "event:create",
        "event:read",
        "event:update",
        "event:delete",
        // Invitation management - full CRUD
        "invitation:create",
        "invitation:read",
        "invitation:update",
        "invitation:delete",
        // Photo management - full CRUD
        "photo:create",
        "photo:read",
        "photo:update",
        "photo:delete",
        // Guest management - full CRUD
        "guest:create",
        "guest:read",
        "guest:update",
        "guest:delete",
        // Vendor management - full CRUD
        "vendor:create",
        "vendor:read",
        "vendor:update",
        "vendor:delete",
        // Project management - full CRUD
        "project:create",
        "project:read",
        "project:update",
        "project:delete",
        // Payment management - full CRUD
        "payment:create",
        "payment:read",
        "payment:update",
        "payment:delete",
        // Settings management
        "setting:read",
        "setting:update",
        // Role and permission management
        "role:create",
        "role:read",
        "role:update",
        "role:delete",
        "permission:create",
        "permission:read",
        "permission:update",
        "permission:delete",
      ],

      USER: [
        // Basic user permissions
        "user:read",
        "user:update",
        // Event viewing
        "event:read",
        // Invitation management
        "invitation:create",
        "invitation:read",
        "invitation:update",
        // Photo viewing and basic upload
        "photo:read",
        "photo:create",
        // Guest viewing
        "guest:read",
        // Vendor viewing
        "vendor:read",
      ],

      GUEST: [
        // Limited viewing permissions only
        "event:read",
        "invitation:read",
        "photo:read",
        "guest:read",
        "vendor:read",
      ],

      MODERATOR: [
        // User management (limited)
        "user:read",
        "user:update",
        // Content moderation
        "photo:read",
        "photo:update",
        "photo:delete",
        // Guest management
        "guest:read",
        "guest:update",
        // Event management (limited)
        "event:read",
        "event:update",
      ],

      EDITOR: [
        // Event management
        "event:read",
        "event:update",
        // Invitation management
        "invitation:read",
        "invitation:update",
        // Photo management
        "photo:read",
        "photo:update",
        // Guest management
        "guest:read",
        "guest:update",
        // Vendor management
        "vendor:read",
        "vendor:update",
      ],

      PHOTOGRAPHER: [
        // Photo management
        "photo:create",
        "photo:read",
        "photo:update",
        "photo:delete",
        // Event viewing
        "event:read",
        // Guest viewing
        "guest:read",
      ],

      VENDOR: [
        // Vendor self-management
        "vendor:read",
        "vendor:update",
        // Event viewing
        "event:read",
        // Guest viewing
        "guest:read",
      ],

      PREMIUM_USER: [
        // Enhanced user permissions
        "user:read",
        "user:update",
        // Event management
        "event:create",
        "event:read",
        "event:update",
        // Invitation management
        "invitation:create",
        "invitation:read",
        "invitation:update",
        // Photo management
        "photo:create",
        "photo:read",
        "photo:update",
        // Guest management
        "guest:create",
        "guest:read",
        "guest:update",
        // Vendor management
        "vendor:create",
        "vendor:read",
        "vendor:update",
        // Payment management
        "payment:read",
      ],
    };

    // Generate role_permissions records
    const rolePermissions = [];

    roles.forEach((role) => {
      const roleName = role.role_name;
      const permissionsForRole = rolePermissionsMapping[roleName] || [];

      permissionsForRole.forEach((permissionKey) => {
        const permissionId = permissionMap[permissionKey];
        if (permissionId) {
          rolePermissions.push({
            role_id: role.id,
            permission_id: permissionId,
            created_at: new Date(),
            updated_at: new Date(),
          });
        } else {
          console.warn(
            `Permission not found: ${permissionKey} for role: ${roleName}`
          );
        }
      });
    });

    // Insert the role permissions
    if (rolePermissions.length > 0) {
      await queryInterface.bulkInsert("role_permissions", rolePermissions);
    }

    console.log(`Created ${rolePermissions.length} role-permission mappings`);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("role_permissions", null, {});
  },
};
