"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProjectGuestLog extends Model {
    static associate(models) {
      ProjectGuestLog.belongsTo(models.ProjectGuest, {
        foreignKey: "project_guest_id",
        as: "projectGuest",
      });
    }
  }

  ProjectGuestLog.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      project_guest_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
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
      modelName: "ProjectGuestLog",
      tableName: "project_guest_logs",
      underscored: true,
      timestamps: false,
    }
  );

  return ProjectGuestLog;
};
