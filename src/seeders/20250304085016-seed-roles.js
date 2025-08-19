"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    "use strict";

    await queryInterface.bulkInsert("roles", [
      {
        id: 1,
        role_name: "ADMIN",
        is_premium: 0,
        description:
          "Full access to the system, including managing users and settings.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 2,
        role_name: "USER",
        is_premium: 0,
        description:
          "Regular user with basic access to invitation and event features.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 3,
        role_name: "GUEST",
        is_premium: 0,
        description:
          "Limited access, can only view shared invitations and content.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 4,
        role_name: "MODERATOR",
        is_premium: 0,
        description: "Can manage users and moderate event content.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 5,
        role_name: "EDITOR",
        is_premium: 0,
        description: "Can edit event details, invitations, and content.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 6,
        role_name: "PHOTOGRAPHER",
        is_premium: 0,
        description: "Can upload and manage wedding photos.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 7,
        role_name: "VENDOR",
        is_premium: 0,
        description: "Handles event logistics like catering, decorations, etc.",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 8,
        role_name: "PREMIUM_USER",
        is_premium: 1,
        description: "A paying user with access to premium features.",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("roles", {
      role_name: [
        "ADMIN",
        "USER",
        "MODERATOR",
        "EDITOR",
        "PHOTOGRAPHER",
        "VENDOR",
        "PREMIUM_USER",
      ],
    });
  },
};
