"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("project_guests", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      project_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      phone: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      family_members: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      expected_members: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      extra_info: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      },
    });

    await queryInterface.addIndex("project_guests", ["project_id"], {
      unique: true,
      name: "project_guest_unique",
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("project_guests");
  },
};
