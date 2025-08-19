"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Remove the incorrect unique constraint on project_id
    await queryInterface.removeIndex("project_guests", "project_guest_unique");

    // Add a proper unique constraint on project_id + name combination
    // This ensures no duplicate names within the same project
    await queryInterface.addIndex("project_guests", ["project_id", "name"], {
      unique: true,
      name: "project_guest_name_unique",
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove the new unique constraint
    await queryInterface.removeIndex(
      "project_guests",
      "project_guest_name_unique"
    );

    // Restore the original incorrect constraint
    await queryInterface.addIndex("project_guests", ["project_id"], {
      unique: true,
      name: "project_guest_unique",
    });
  },
};
