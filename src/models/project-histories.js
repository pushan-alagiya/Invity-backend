"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProjectEventHistory extends Model {
    static associate(models) {
      // Association with User
      ProjectEventHistory.belongsTo(models.User, {
        foreignKey: "changed_by_user_id",
        as: "changedByUser",
      });
    }
  }

  ProjectEventHistory.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      entity_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      entity_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      field_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      old_value: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      new_value: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      changed_by_user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "ProjectEventHistory",
      tableName: "project_event_histories",
      underscored: true,
      timestamps: false, // Since we only need created_at explicitly
    }
  );

  return ProjectEventHistory;
};
