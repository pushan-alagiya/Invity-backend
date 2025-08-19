"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("payments", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      payment_type: {
        type: Sequelize.ENUM(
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
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      currency: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "USD",
      },
      transaction_id: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      payment_gateway: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Payment gateway used (e.g., Stripe, PayPal, Razorpay)",
      },
      status: {
        type: Sequelize.ENUM("pending", "successful", "failed", "refunded"),
        allowNull: false,
        defaultValue: "pending",
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: "Description of what the payment is for",
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: "Additional payment metadata",
      },
      payment_date: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // Indexes for faster queries
    await queryInterface.addIndex("payments", ["user_id"]);
    await queryInterface.addIndex("payments", ["transaction_id"]);
    await queryInterface.addIndex("payments", ["payment_type"]);
    await queryInterface.addIndex("payments", ["status"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("payments");
  },
};
