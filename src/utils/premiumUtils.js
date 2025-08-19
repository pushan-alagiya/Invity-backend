"use strict";

const { User, Role, UserRole } = require("../models");

/**
 * Utility functions for managing premium user functionality
 * Uses role-based system instead of subscription tables
 */
class PremiumUtils {
  /**
   * Check if a user has premium access
   * @param {number} userId - User ID to check
   * @returns {Promise<boolean>} - True if user has premium access
   */
  static async isPremiumUser(userId) {
    try {
      const user = await User.findByPk(userId, {
        include: [
          {
            model: Role,
            as: "roles",
            where: { role_name: "PREMIUM_USER" },
            through: { attributes: [] },
          },
        ],
      });

      return user && user.roles && user.roles.length > 0;
    } catch (error) {
      console.error("Error checking premium status:", error);
      return false;
    }
  }

  /**
   * Grant premium access to a user
   * @param {number} userId - User ID to grant premium access to
   * @returns {Promise<boolean>} - True if successfully granted
   */
  static async grantPremiumAccess(userId) {
    try {
      // Get the PREMIUM_USER role
      const premiumRole = await Role.findOne({
        where: { role_name: "PREMIUM_USER" },
      });

      if (!premiumRole) {
        console.error("PREMIUM_USER role not found");
        return false;
      }

      // Check if user already has premium role
      const existingRole = await UserRole.findOne({
        where: { user_id: userId, role_id: premiumRole.id },
      });

      if (existingRole) {
        return true; // Already has premium access
      }

      // Grant premium role
      await UserRole.create({
        user_id: userId,
        role_id: premiumRole.id,
      });

      return true;
    } catch (error) {
      console.error("Error granting premium access:", error);
      return false;
    }
  }

  /**
   * Remove premium access from a user
   * @param {number} userId - User ID to remove premium access from
   * @returns {Promise<boolean>} - True if successfully removed
   */
  static async removePremiumAccess(userId) {
    try {
      // Get the PREMIUM_USER role
      const premiumRole = await Role.findOne({
        where: { role_name: "PREMIUM_USER" },
      });

      if (!premiumRole) {
        console.error("PREMIUM_USER role not found");
        return false;
      }

      // Remove premium role
      await UserRole.destroy({
        where: { user_id: userId, role_id: premiumRole.id },
      });

      return true;
    } catch (error) {
      console.error("Error removing premium access:", error);
      return false;
    }
  }

  /**
   * Get all premium users
   * @returns {Promise<Array>} - Array of premium users
   */
  static async getPremiumUsers() {
    try {
      const premiumRole = await Role.findOne({
        where: { role_name: "PREMIUM_USER" },
      });

      if (!premiumRole) {
        return [];
      }

      const premiumUsers = await User.findAll({
        include: [
          {
            model: Role,
            as: "roles",
            where: { id: premiumRole.id },
            through: { attributes: [] },
          },
        ],
        attributes: ["id", "name", "email", "created_at"],
      });

      return premiumUsers;
    } catch (error) {
      console.error("Error getting premium users:", error);
      return [];
    }
  }

  /**
   * Get premium user count
   * @returns {Promise<number>} - Number of premium users
   */
  static async getPremiumUserCount() {
    try {
      const premiumRole = await Role.findOne({
        where: { role_name: "PREMIUM_USER" },
      });

      if (!premiumRole) {
        return 0;
      }

      const count = await UserRole.count({
        where: { role_id: premiumRole.id },
      });

      return count;
    } catch (error) {
      console.error("Error getting premium user count:", error);
      return 0;
    }
  }

  /**
   * Check if a feature requires premium access
   * @param {string} featureName - Name of the feature to check
   * @returns {boolean} - True if feature requires premium
   */
  static isPremiumFeature(featureName) {
    const premiumFeatures = [
      "unlimited_projects",
      "advanced_analytics",
      "custom_templates",
      "priority_support",
      "bulk_operations",
      "advanced_guest_management",
      "vendor_management",
      "photo_gallery_unlimited",
    ];

    return premiumFeatures.includes(featureName);
  }

  /**
   * Get list of premium features
   * @returns {Array} - Array of premium feature names
   */
  static getPremiumFeatures() {
    return [
      "unlimited_projects",
      "advanced_analytics",
      "custom_templates",
      "priority_support",
      "bulk_operations",
      "advanced_guest_management",
      "vendor_management",
      "photo_gallery_unlimited",
    ];
  }

  /**
   * Validate premium feature access
   * @param {number} userId - User ID to check
   * @param {string} featureName - Feature name to validate
   * @returns {Promise<boolean>} - True if user can access the feature
   */
  static async canAccessPremiumFeature(userId, featureName) {
    if (!this.isPremiumFeature(featureName)) {
      return true; // Non-premium features are accessible to all
    }

    return await this.isPremiumUser(userId);
  }
}

module.exports = PremiumUtils;
