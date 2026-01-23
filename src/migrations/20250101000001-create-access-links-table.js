"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("access_links", {
      id: {
        type: Sequelize.STRING,
        primaryKey: true,
        allowNull: false,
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
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      access_code: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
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

    // Create unique constraint for access_code
    await queryInterface.addConstraint("access_links", {
      fields: ["access_code"],
      type: "unique",
      name: "access_links_code_unique",
    });

    // Create indexes for better performance
    await queryInterface.addIndex("access_links", ["project_id"], {
      name: "access_links_project_index",
    });

    await queryInterface.addIndex("access_links", ["created_by"], {
      name: "access_links_created_by_index",
    });

    await queryInterface.addIndex("access_links", ["is_active"], {
      name: "access_links_active_index",
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("access_links");
  },
};

