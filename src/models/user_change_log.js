"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class UserChangeLog extends Model {
    static associate(models) {
      UserChangeLog.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });

      UserChangeLog.belongsTo(models.User, {
        foreignKey: "changed_by",
        as: "changer",
      });
    }
  }

  UserChangeLog.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      activity: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "",
      },
      description: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "",
      },
      changed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "UserChangeLog",
      tableName: "user_change_log",
      underscored: false, // Converts camelCase to snake_case
      timestamps: false, // Only created_at is needed, no updated_at
    }
  );

  return UserChangeLog;
};
