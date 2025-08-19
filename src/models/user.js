"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // Define associations here
      User.belongsToMany(models.Role, {
        through: models.UserRole,
        foreignKey: "user_id",
        as: "roles",
      });

      // Other associations
      User.hasMany(models.Session, {
        foreignKey: "user_id",
        as: "sessions",
      });

      User.hasMany(models.Project, {
        foreignKey: "owner",
        as: "projects",
      });

      User.hasMany(models.UserChangeLog, {
        foreignKey: "user_id",
        as: "changeLogs",
      });

      User.hasMany(models.UserRole, {
        foreignKey: "user_id",
        as: "userRoles",
      });
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      phone_number: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      city: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      state: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      zip_code: {
        type: DataTypes.STRING(10),
        allowNull: true,
      },
      office_phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      company_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      channel_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      is_verified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      password: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      profile_picture: {
        type: DataTypes.TEXT, // For URL
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM("active", "inactive", "banned"),
        defaultValue: "active",
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "user", // Ensure this matches your table name
      paranoid: true, // Enable soft deletes
      underscored: false, // Use snake_case for column names
      timestamps: false, // Do not use createdAt and updatedAt
    }
  );
  return User;
};
