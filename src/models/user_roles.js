"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class UserRole extends Model {
    static associate(models) {
      // Define associations
      UserRole.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });

      UserRole.belongsTo(models.Role, {
        foreignKey: "role_id",
        as: "role",
      });
    }
  }

  UserRole.init(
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
      },
      role_id: {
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
    },
    {
      sequelize,
      modelName: "UserRole",
      tableName: "user_roles",
      underscored: false, // Converts camelCase fields to snake_case
      timestamps: false, // Enables createdAt & updatedAt
    }
  );

  return UserRole;
};
