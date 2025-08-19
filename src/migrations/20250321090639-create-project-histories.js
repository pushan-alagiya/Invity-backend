"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("project_event_histories", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      entity_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
        comment: "Indicates whether the history is for a project or event",
      },
      entity_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: "The ID of the project or event being tracked",
      },
      field_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: "The name of the field that was changed",
      },
      old_value: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: "The previous value of the field",
      },
      new_value: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: "The updated value of the field",
      },
      changed_by_user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: "The user who made the change",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: Sequelize.fn("NOW"),
        comment: "The timestamp when this change was recorded",
      },
    });

    await queryInterface.addIndex("project_event_histories", [
      "entity_type",
      "entity_id",
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("project_event_histories");
  },
};
