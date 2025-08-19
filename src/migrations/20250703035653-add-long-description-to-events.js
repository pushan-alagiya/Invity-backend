"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add long_description column to events table
    await queryInterface.addColumn("events", "long_description", {
      type: Sequelize.TEXT,
      allowNull: true,
      after: "description",
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove the long_description column
    await queryInterface.removeColumn("events", "long_description");
  },
};
