"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add status column to event_guest table
    await queryInterface.addColumn("event_guest", "status", {
      type: Sequelize.ENUM("CONFIRMED", "PENDING", "DECLINED"),
      allowNull: false,
      defaultValue: "PENDING",
      after: "expected_members",
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove the status column
    await queryInterface.removeColumn("event_guest", "status");
    // Note: In MySQL, ENUM types are automatically removed when the column is dropped
    // No need to explicitly drop the ENUM type
  },
};
