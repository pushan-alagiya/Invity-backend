"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Payment extends Model {
    static associate(models) {
      Payment.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });
    }
  }

  Payment.init(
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
      payment_type: {
        type: DataTypes.ENUM(
          "premium_upgrade",
          "feature_purchase",
          "subscription",
          "other"
        ),
        allowNull: false,
        defaultValue: "other",
        comment: "Type of payment being made",
      },
      amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      currency: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "USD",
      },
      transaction_id: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      payment_gateway: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Payment gateway used (e.g., Stripe, PayPal, Razorpay)",
      },
      status: {
        type: DataTypes.ENUM("pending", "successful", "failed", "refunded"),
        allowNull: false,
        defaultValue: "pending",
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "Description of what the payment is for",
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: "Additional payment metadata",
      },
      payment_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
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
      modelName: "Payment",
      tableName: "payments",
      underscored: true, // Converts camelCase to snake_case
      timestamps: false, // Use custom created_at and updated_at
    }
  );

  return Payment;
};
