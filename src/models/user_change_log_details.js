"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class UserChangeLogDetail extends Model {
    static associate(models) {
      UserChangeLogDetail.belongsTo(models.UserChangeLog, {
        foreignKey: "change_log_id",
        as: "changeLog",
      });
    }
  }

  UserChangeLogDetail.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
      },
      change_log_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      field: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      old_value: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      new_value: {
        type: DataTypes.STRING,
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
      modelName: "UserChangeLogDetail",
      tableName: "user_change_log_details",
      underscored: false, // Converts camelCase to snake_case
      timestamps: false, // Enables createdAt & updatedAt
    }
  );

  return UserChangeLogDetail;
};
