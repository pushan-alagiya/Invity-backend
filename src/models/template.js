"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Template extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // Define associations here
      Template.belongsTo(models.Project, {
        foreignKey: "project_id",
        as: "project",
      });

      Template.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      Template.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });

      Template.belongsTo(models.User, {
        foreignKey: "updated_by",
        as: "updater",
      });
    }
  }

  Template.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      project_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      event_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 255],
        },
      },
      template_data: {
        type: DataTypes.JSON,
        allowNull: false,
        validate: {
          notNull: true,
          isValidTemplateData(value) {
            if (!value || typeof value !== "object") {
              throw new Error("Template data must be a valid JSON object");
            }

            // Basic validation for required fields
            if (
              !value.id ||
              !value.name ||
              !value.pages ||
              !Array.isArray(value.pages)
            ) {
              throw new Error(
                "Template data must contain id, name, and pages array"
              );
            }
          },
        },
      },
      version: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "1.0.0",
        validate: {
          is: /^\d+\.\d+\.\d+$/,
        },
      },
      status: {
        type: DataTypes.ENUM("draft", "published", "archived"),
        allowNull: false,
        defaultValue: "draft",
      },
      is_default: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "Template",
      tableName: "templates",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      deletedAt: "deleted_at",
      paranoid: true, // Soft deletes
      indexes: [
        {
          fields: ["project_id"],
        },
        {
          fields: ["event_id"],
        },
        {
          fields: ["status"],
        },
        {
          fields: ["is_default"],
        },
        {
          fields: ["created_by"],
        },
        {
          fields: ["deleted_at"],
        },
        // Removed the problematic unique constraint - handling uniqueness in application logic
      ],
      hooks: {
        beforeCreate: async (template, options) => {
          // Disabled - logic handled explicitly in controller
          return;
        },
        beforeUpdate: async (template, options) => {
          // Temporarily disabled to isolate the validation error
          // The logic is now handled explicitly in the controller
          return;
        },
      },
    }
  );

  return Template;
};
