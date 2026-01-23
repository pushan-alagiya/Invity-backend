"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class AccessLink extends Model {
    static associate(models) {
      // Define associations
      AccessLink.belongsTo(models.Project, {
        foreignKey: "project_id",
        as: "project",
      });

      AccessLink.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "createdBy",
      });
    }
  }

  AccessLink.init(
    {
      id: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      project_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "projects",
          key: "id",
        },
      },
      permission_level: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1, // READ level by default
        validate: {
          min: 1,
          max: 7,
        },
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
      },
      access_code: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      expires_at: {
        type: DataTypes.DATE,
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
    },
    {
      sequelize,
      modelName: "AccessLink",
      tableName: "access_links",
      underscored: false,
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ["access_code"],
          name: "access_links_code_unique",
        },
        {
          fields: ["project_id"],
          name: "access_links_project_index",
        },
        {
          fields: ["created_by"],
          name: "access_links_created_by_index",
        },
        {
          fields: ["is_active"],
          name: "access_links_active_index",
        },
      ],
    }
  );

  return AccessLink;
};

