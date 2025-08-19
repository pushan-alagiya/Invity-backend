"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("project_access", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      project_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "projects",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      permission_level: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: {
          min: 1,
          max: 10,
        },
      },
      granted_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // Create unique constraint
    await queryInterface.addConstraint("project_access", {
      fields: ["user_id", "project_id"],
      type: "unique",
      name: "project_access_user_project_unique",
    });

    // Create indexes for better performance
    await queryInterface.addIndex("project_access", ["project_id"], {
      name: "project_access_project_index",
    });

    await queryInterface.addIndex("project_access", ["user_id"], {
      name: "project_access_user_index",
    });

    await queryInterface.addIndex("project_access", ["permission_level"], {
      name: "project_access_permission_index",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("project_access");
  },
};
