"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    // Add position field after id column
    await queryInterface.addColumn("project_guests", "position", {
      type: Sequelize.INTEGER,
      allowNull: true,
      after: "id",
    });
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    // Remove the position column
    await queryInterface.removeColumn("project_guests", "position");
  },
};
