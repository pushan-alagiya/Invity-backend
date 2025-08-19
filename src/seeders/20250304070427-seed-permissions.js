"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert("permissions", [
      // User permissions
      {
        resource: "user",
        action: "create",
        description: "Can create new users",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "user",
        action: "read",
        description: "Can view user information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "user",
        action: "update",
        description: "Can update user information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "user",
        action: "delete",
        description: "Can delete users",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Event permissions
      {
        resource: "event",
        action: "create",
        description: "Can create new events",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "event",
        action: "read",
        description: "Can view event details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "event",
        action: "update",
        description: "Can update event details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "event",
        action: "delete",
        description: "Can delete events",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Invitation permissions
      {
        resource: "invitation",
        action: "create",
        description: "Can create new invitations",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "invitation",
        action: "read",
        description: "Can view invitations and event details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "invitation",
        action: "update",
        description: "Can edit invitations",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "invitation",
        action: "delete",
        description: "Can delete invitations",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Photo permissions
      {
        resource: "photo",
        action: "create",
        description: "Can upload photos to the event gallery",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "photo",
        action: "read",
        description: "Can view event photos",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "photo",
        action: "update",
        description: "Can edit photo details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "photo",
        action: "delete",
        description: "Can delete photos",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Guest permissions
      {
        resource: "guest",
        action: "create",
        description: "Can add guests to the event",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "guest",
        action: "read",
        description: "Can view the guest list for the event",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "guest",
        action: "update",
        description: "Can update guest information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "guest",
        action: "delete",
        description: "Can remove guests from the event",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Vendor permissions
      {
        resource: "vendor",
        action: "create",
        description: "Can add new vendors",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "vendor",
        action: "read",
        description: "Can view the list of vendors for the event",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "vendor",
        action: "update",
        description: "Can update vendor information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "vendor",
        action: "delete",
        description: "Can remove vendors",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Project permissions
      {
        resource: "project",
        action: "create",
        description: "Can create new projects",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "project",
        action: "read",
        description: "Can view project details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "project",
        action: "update",
        description: "Can update project details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "project",
        action: "delete",
        description: "Can delete projects",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Payment permissions
      {
        resource: "payment",
        action: "create",
        description: "Can create new payments",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "payment",
        action: "read",
        description: "Can view payment details",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "payment",
        action: "update",
        description: "Can update payment information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "payment",
        action: "delete",
        description: "Can delete payments",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Settings permissions
      {
        resource: "setting",
        action: "read",
        description: "Can view system settings",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "setting",
        action: "update",
        description: "Can update system settings and configurations",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Role permissions
      {
        resource: "role",
        action: "create",
        description: "Can create new roles",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "role",
        action: "read",
        description: "Can view role information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "role",
        action: "update",
        description: "Can update role information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "role",
        action: "delete",
        description: "Can delete roles",
        created_at: new Date(),
        updated_at: new Date(),
      },

      // Permission management
      {
        resource: "permission",
        action: "create",
        description: "Can create new permissions",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "permission",
        action: "read",
        description: "Can view permission information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "permission",
        action: "update",
        description: "Can update permission information",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        resource: "permission",
        action: "delete",
        description: "Can delete permissions",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("permissions", null, {});
  },
};
