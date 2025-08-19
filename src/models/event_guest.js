"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventGuest extends Model {
    static associate(models) {
      EventGuest.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });
      EventGuest.belongsTo(models.ProjectGuest, {
        foreignKey: "guest_id",
        as: "guest",
      });
    }
  }

  EventGuest.init(
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      event_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      guest_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      expected_members: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM("CONFIRMED", "PENDING", "DECLINED"),
        allowNull: false,
        defaultValue: "PENDING",
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "EventGuest",
      tableName: "event_guest",
      underscored: true,
      timestamps: false,
    }
  );

  return EventGuest;
};
