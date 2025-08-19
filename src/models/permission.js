"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Permission extends Model {
    static associate(models) {
      // Define associations if needed
      Permission.belongsToMany(models.Role, {
        through: models.RolePermission,
        foreignKey: "permission_id",
        as: "roles",
      });
    }

    // Helper method to get permission identifier
    getPermissionKey() {
      return `${this.resource}:${this.action}`;
    }

    // Static method to create permission from resource and action
    static async findOrCreateByResourceAction(
      resource,
      action,
      description = null
    ) {
      const [permission, created] = await this.findOrCreate({
        where: { resource, action },
        defaults: { description },
      });
      return permission;
    }
  }

  Permission.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
      },
      resource: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      description: {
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
      modelName: "Permission",
      tableName: "permissions",
      underscored: false, // Converts camelCase to snake_case
      timestamps: false, // Enables createdAt & updatedAt
      indexes: [
        {
          unique: true,
          fields: ["resource", "action"],
          name: "permissions_resource_action_unique",
        },
        {
          fields: ["resource", "action"],
          name: "permissions_resource_action_index",
        },
      ],
    }
  );

  return Permission;
};
