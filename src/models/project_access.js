"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProjectAccess extends Model {
    static associate(models) {
      // Define associations
      ProjectAccess.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });

      ProjectAccess.belongsTo(models.Project, {
        foreignKey: "project_id",
        as: "project",
      });

      ProjectAccess.belongsTo(models.User, {
        foreignKey: "granted_by",
        as: "grantedBy",
      });
    }
  }

  ProjectAccess.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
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
          max: 10,
        },
      },
      granted_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "user",
          key: "id",
        },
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
      modelName: "ProjectAccess",
      tableName: "project_access",
      underscored: false,
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ["user_id", "project_id"],
          name: "project_access_user_project_unique",
        },
        {
          fields: ["project_id"],
          name: "project_access_project_index",
        },
        {
          fields: ["user_id"],
          name: "project_access_user_index",
        },
      ],
    }
  );

  return ProjectAccess;
};
