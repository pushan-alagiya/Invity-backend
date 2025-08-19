const {
  User,
  Project,
  Events,
  ProjectGuest,
  EventGuest,
  Template,
  UserRole,
  Role,
  Permission,
  RolePermission,
} = require("../../models");
const { Op } = require("sequelize");
const { APIError, ErrorHandler } = require("../../helpers/errorHandler");

// Test endpoint to verify admin logic without authentication
exports.testAdmin = async (req, res) => {
  try {
    // Test with a specific user ID (admin user)
    const userId = 6; // Admin user ID

    // Check if user is admin
    const user = await User.findByPk(userId, {
      include: [{ model: Role, as: "roles" }],
    });

    console.log("User found:", user ? "Yes" : "No");
    console.log(
      "User roles:",
      user?.roles?.map((r) => r.role_name)
    );

    const isAdmin = user?.roles?.some((role) => role.role_name === "ADMIN");
    console.log("Is admin:", isAdmin);

    res.json({
      success: true,
      message: "Admin test completed",
      data: {
        userFound: !!user,
        roles: user?.roles?.map((r) => r.role_name) || [],
        isAdmin: isAdmin,
      },
    });
  } catch (error) {
    console.error("Error in admin test:", error);
    res.status(500).json({
      success: false,
      message: "Admin test failed",
      error: error.message,
    });
  }
};

// Get admin statistics
exports.getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if user is admin
    const user = await User.findByPk(userId, {
      include: [{ model: Role, as: "roles" }],
    });

    const isAdmin = user?.roles?.some((role) => role.role_name === "ADMIN");
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    // Get total counts with error handling
    let totalUsers = 0,
      totalProjects = 0,
      totalEvents = 0,
      totalGuests = 0;
    let pendingInvitations = 0,
      confirmedInvitations = 0,
      declinedInvitations = 0;

    try {
      totalUsers = await User.count();
    } catch (error) {
      console.error("Error counting users:", error);
    }

    try {
      totalProjects = await Project.count();
    } catch (error) {
      console.error("Error counting projects:", error);
    }

    try {
      totalEvents = await Events.count();
    } catch (error) {
      console.error("Error counting events:", error);
    }

    try {
      totalGuests = await ProjectGuest.count();
    } catch (error) {
      console.error("Error counting project guests:", error);
    }

    try {
      pendingInvitations = await EventGuest.count({
        where: { status: "PENDING" },
      });
    } catch (error) {
      console.error("Error counting pending invitations:", error);
    }

    try {
      confirmedInvitations = await EventGuest.count({
        where: { status: "CONFIRMED" },
      });
    } catch (error) {
      console.error("Error counting confirmed invitations:", error);
    }

    try {
      declinedInvitations = await EventGuest.count({
        where: { status: "DECLINED" },
      });
    } catch (error) {
      console.error("Error counting declined invitations:", error);
    }

    const stats = {
      totalUsers,
      totalProjects,
      totalEvents,
      totalGuests,
      totalEmailsSent: confirmedInvitations + declinedInvitations, // Estimate based on responses
      activeUsers: totalUsers, // Placeholder - no last_login field
      pendingInvitations,
      confirmedInvitations,
      declinedInvitations,
    };

    res.json({
      success: true,
      message: "Admin statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    console.error("Error getting admin stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve admin statistics",
      error: error.message,
    });
  }
};

// Get recent activity
exports.getActivity = async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if user is admin
    const user = await User.findByPk(userId, {
      include: [{ model: Role, as: "roles" }],
    });

    const isAdmin = user?.roles?.some((role) => role.role_name === "ADMIN");
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    // Get recent activities from database with error handling
    let recentUsers = [];
    let recentProjects = [];
    let recentEvents = [];

    try {
      recentUsers = await User.findAll({
        order: [["created_at", "DESC"]],
        limit: 5,
        attributes: ["id", "name", "email", "created_at"],
      });
    } catch (error) {
      console.error("Error fetching recent users:", error);
    }

    try {
      recentProjects = await Project.findAll({
        order: [["created_at", "DESC"]],
        limit: 5,
        include: [{ model: User, as: "user", attributes: ["name", "email"] }],
        attributes: ["id", "name", "created_at"],
      });
    } catch (error) {
      console.error("Error fetching recent projects:", error);
    }

    try {
      recentEvents = await Events.findAll({
        order: [["created_at", "DESC"]],
        limit: 5,
        include: [{ model: Project, as: "project", attributes: ["name"] }],
        attributes: ["id", "name", "created_at"],
      });
    } catch (error) {
      console.error("Error fetching recent events:", error);
    }

    // Format activities
    const activities = [];
    let activityId = 1;

    // Add recent user registrations
    recentUsers.forEach((user) => {
      activities.push({
        id: activityId++,
        type: "user_registration",
        description: `New user registered: ${user.name}`,
        user: user.email,
        timestamp: user.created_at,
        status: "success",
      });
    });

    // Add recent project creations
    recentProjects.forEach((project) => {
      activities.push({
        id: activityId++,
        type: "project_created",
        description: `New project created: ${project.name}`,
        user: project.user?.email || "Unknown",
        timestamp: project.created_at,
        status: "success",
      });
    });

    // Add recent event creations
    recentEvents.forEach((event) => {
      activities.push({
        id: activityId++,
        type: "event_created",
        description: `New event created: ${event.name}`,
        user: event.project?.name || "Unknown Project",
        timestamp: event.created_at,
        status: "success",
      });
    });

    // Sort by timestamp and take latest 10
    const recentActivity = activities
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    res.json({
      success: true,
      message: "Recent activity retrieved successfully",
      data: recentActivity,
    });
  } catch (error) {
    console.error("Error getting recent activity:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve recent activity",
      error: error.message,
    });
  }
};

// Get system health
exports.getHealth = async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if user is admin
    const user = await User.findByPk(userId, {
      include: [{ model: Role, as: "roles" }],
    });

    const isAdmin = user?.roles?.some((role) => role.role_name === "ADMIN");
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    // Test database connection
    let databaseStatus = "healthy";
    try {
      await require("../../config/config").development.authenticate();
    } catch (error) {
      console.error("Database connection test failed:", error);
      databaseStatus = "error";
    }

    // Test email service (placeholder)
    const emailServiceStatus = "healthy";

    // Get storage info (placeholder)
    const storageStatus = "healthy";

    // Get last backup time (placeholder)
    const lastBackup = new Date().toISOString();

    // Calculate uptime (placeholder)
    const uptime = "2 days, 5 hours, 30 minutes";

    const systemHealth = {
      database: databaseStatus,
      emailService: emailServiceStatus,
      storage: storageStatus,
      lastBackup,
      uptime,
    };

    res.json({
      success: true,
      message: "System health retrieved successfully",
      data: systemHealth,
    });
  } catch (error) {
    console.error("Error getting system health:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve system health",
      error: error.message,
    });
  }
};

// Get user statistics for admin dashboard
exports.getUserStats = async (req, res) => {
  try {
    // Get total users count
    const totalUsers = await User.count();

    // Get active users (users who are verified and active)
    const activeUsers = await User.count({
      where: {
        is_verified: true,
        status: "active",
      },
    });

    // Get pending users (users who haven't verified their email)
    const pendingUsers = await User.count({
      where: {
        is_verified: false,
      },
    });

    // Get admin users count
    const adminUsers = await User.count({
      include: [
        {
          model: Role,
          as: "roles",
          where: {
            role_name: "ADMIN",
          },
        },
      ],
    });

    res.json({
      code: 200,
      message: "User statistics retrieved successfully",
      data: {
        totalUsers,
        activeUsers,
        pendingUsers,
        adminUsers,
      },
    });
  } catch (error) {
    console.error("Error fetching user stats:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch user statistics",
      error: error.message,
    });
  }
};

// Get users list with pagination, search, and filters
exports.getUsers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      role = "",
      status = "",
      sortBy = "created_at",
      sortOrder = "DESC",
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {};
    const includeClause = [
      {
        model: Role,
        as: "roles",
        attributes: ["id", "role_name", "description"],
      },
    ];

    // Search functionality
    if (search) {
      whereClause[require("sequelize").Op.or] = [
        { name: { [require("sequelize").Op.like]: `%${search}%` } },
        { email: { [require("sequelize").Op.like]: `%${search}%` } },
      ];
    }

    // Role filter
    if (role) {
      includeClause[0].where = { role_name: role };
    }

    // Status filter
    if (status) {
      switch (status) {
        case "active":
          whereClause.status = "active";
          break;
        case "inactive":
          whereClause.status = "inactive";
          break;
        case "pending":
          whereClause.is_verified = false;
          break;
        case "verified":
          whereClause.is_verified = true;
          break;
      }
    }

    // Get users with pagination
    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      include: includeClause,
      attributes: [
        "id",
        "name",
        "email",
        "phone_number",
        "is_verified",
        "status",
        "created_at",
        "updated_at",
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      distinct: true,
    });

    // Calculate pagination info
    const totalPages = Math.ceil(count / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      code: 200,
      message: "Users retrieved successfully",
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit),
          hasNextPage,
          hasPrevPage,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch users",
      error: error.message,
    });
  }
};

// Get user by ID for detailed view
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "role_name", "description"],
        },
        {
          model: Project,
          attributes: ["id", "name", "description", "createdAt"],
          through: { attributes: [] },
        },
        {
          model: Event,
          attributes: ["id", "name", "description", "startDate", "endDate"],
          through: { attributes: [] },
        },
      ],
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      throw new APIError("User not found", 404);
    }

    res.json({
      code: 200,
      message: "User retrieved successfully",
      data: user,
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    if (error instanceof APIError) throw error;
    throw new APIError("Failed to fetch user", 500);
  }
};

// Update user status (activate/deactivate)
exports.updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      throw new APIError("User not found", 404);
    }

    user.isActive = isActive;
    await user.save();

    res.json({
      code: 200,
      message: `User ${isActive ? "activated" : "deactivated"} successfully`,
      data: { userId: id, isActive },
    });
  } catch (error) {
    console.error("Error updating user status:", error);
    if (error instanceof APIError) throw error;
    throw new APIError("Failed to update user status", 500);
  }
};

// Update user role
exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { roleId } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      throw new APIError("User not found", 404);
    }

    const role = await Role.findByPk(roleId);
    if (!role) {
      throw new APIError("Role not found", 404);
    }

    await user.setRoles([role]);

    res.json({
      code: 200,
      message: "User role updated successfully",
      data: { userId: id, roleId },
    });
  } catch (error) {
    console.error("Error updating user role:", error);
    if (error instanceof APIError) throw error;
    throw new APIError("Failed to update user role", 500);
  }
};

// Update user details
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone_number, status, is_verified, roleId } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      throw new APIError("User not found", 404);
    }

    // Update user fields
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (phone_number !== undefined) user.phone_number = phone_number;
    if (status !== undefined) user.status = status;
    if (is_verified !== undefined) user.is_verified = is_verified;

    await user.save();

    // Update role if provided
    if (roleId) {
      const role = await Role.findByPk(roleId);
      if (!role) {
        throw new APIError("Role not found", 404);
      }
      await user.setRoles([role]);
    }

    res.json({
      code: 200,
      message: "User updated successfully",
      data: { userId: id },
    });
  } catch (error) {
    console.error("Error updating user:", error);
    if (error instanceof APIError) throw error;
    throw new APIError("Failed to update user", 500);
  }
};

// Delete user (soft delete)
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      throw new APIError("User not found", 404);
    }

    // Check if user is admin
    const userRoles = await user.getRoles();
    const isAdmin = userRoles.some((role) => role.role_name === "ADMIN");
    if (isAdmin) {
      throw new APIError("Cannot delete admin users", 403);
    }

    await user.destroy(); // This will soft delete if paranoid is enabled

    res.json({
      code: 200,
      message: "User deleted successfully",
      data: { userId: id },
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    if (error instanceof APIError) throw error;
    throw new APIError("Failed to delete user", 500);
  }
};

// Get available roles for filtering
exports.getRoles = async (req, res) => {
  try {
    const roles = await Role.findAll({
      attributes: ["id", "role_name", "description"],
      include: [
        {
          model: Permission,
          as: "permissions",
          attributes: ["id", "resource", "action", "description"],
          through: { attributes: [] },
        },
      ],
      order: [["role_name", "ASC"]],
    });

    res.json({
      code: 200,
      message: "Roles retrieved successfully",
      data: roles,
    });
  } catch (error) {
    console.error("Error fetching roles:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch roles",
      error: error.message,
    });
  }
};

// ============ ROLES & PERMISSIONS MANAGEMENT ============

// Get role statistics
exports.getRoleStats = async (req, res) => {
  try {
    const totalRoles = await Role.count();
    const activeRoles = await Role.count({ where: { is_premium: false } });
    const premiumRoles = await Role.count({ where: { is_premium: true } });
    const totalPermissions = await Permission.count();

    res.json({
      code: 200,
      message: "Role statistics retrieved successfully",
      data: {
        totalRoles,
        activeRoles,
        premiumRoles,
        totalPermissions,
      },
    });
  } catch (error) {
    console.error("Error fetching role statistics:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch role statistics",
      error: error.message,
    });
  }
};

// Get all permissions
exports.getPermissions = async (req, res) => {
  try {
    const permissions = await Permission.findAll({
      attributes: ["id", "resource", "action", "description", "created_at"],
      order: [
        ["resource", "ASC"],
        ["action", "ASC"],
      ],
    });

    res.json({
      code: 200,
      message: "Permissions retrieved successfully",
      data: permissions,
    });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch permissions",
      error: error.message,
    });
  }
};

// Create new role
exports.createRole = async (req, res) => {
  try {
    const {
      role_name,
      description,
      is_premium = false,
      permissions = [],
    } = req.body;

    // Check if role already exists
    const existingRole = await Role.findOne({ where: { role_name } });
    if (existingRole) {
      return res.status(400).json({
        code: 400,
        message: "Role with this name already exists",
        success: false,
      });
    }

    // Create role
    const newRole = await Role.create({
      role_name,
      description,
      is_premium,
    });

    // Assign permissions if provided
    if (permissions.length > 0) {
      const permissionInstances = await Permission.findAll({
        where: { id: permissions },
      });
      await newRole.setPermissions(permissionInstances);
    }

    // Fetch the created role with permissions
    const createdRole = await Role.findByPk(newRole.id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          attributes: ["id", "resource", "action", "description"],
          through: { attributes: [] },
        },
      ],
    });

    res.status(201).json({
      code: 201,
      message: "Role created successfully",
      data: createdRole,
      success: true,
    });
  } catch (error) {
    console.error("Error creating role:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to create role",
      error: error.message,
      success: false,
    });
  }
};

// Update role
exports.updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role_name, description, is_premium, permissions } = req.body;

    const role = await Role.findByPk(id);
    if (!role) {
      return res.status(404).json({
        code: 404,
        message: "Role not found",
        success: false,
      });
    }

    // Check if role name is being changed and if it already exists
    if (role_name && role_name !== role.role_name) {
      const existingRole = await Role.findOne({ where: { role_name } });
      if (existingRole) {
        return res.status(400).json({
          code: 400,
          message: "Role with this name already exists",
          success: false,
        });
      }
    }

    // Update role fields
    if (role_name !== undefined) role.role_name = role_name;
    if (description !== undefined) role.description = description;
    if (is_premium !== undefined) role.is_premium = is_premium;

    await role.save();

    // Update permissions if provided
    if (permissions !== undefined) {
      const permissionInstances = await Permission.findAll({
        where: { id: permissions },
      });
      await role.setPermissions(permissionInstances);
    }

    // Fetch the updated role with permissions
    const updatedRole = await Role.findByPk(id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          attributes: ["id", "resource", "action", "description"],
          through: { attributes: [] },
        },
      ],
    });

    res.json({
      code: 200,
      message: "Role updated successfully",
      data: updatedRole,
      success: true,
    });
  } catch (error) {
    console.error("Error updating role:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to update role",
      error: error.message,
      success: false,
    });
  }
};

// Delete role
exports.deleteRole = async (req, res) => {
  try {
    const { id } = req.params;

    const role = await Role.findByPk(id);
    if (!role) {
      return res.status(404).json({
        code: 404,
        message: "Role not found",
        success: false,
      });
    }

    // Check if role is being used by any users
    const usersWithRole = await User.count({
      include: [
        {
          model: Role,
          as: "roles",
          where: { id },
        },
      ],
    });

    if (usersWithRole > 0) {
      return res.status(400).json({
        code: 400,
        message: "Cannot delete role that is assigned to users",
        success: false,
      });
    }

    // Remove all permissions from the role
    await role.setPermissions([]);

    // Delete the role
    await role.destroy();

    res.json({
      code: 200,
      message: "Role deleted successfully",
      data: { roleId: id },
      success: true,
    });
  } catch (error) {
    console.error("Error deleting role:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to delete role",
      error: error.message,
      success: false,
    });
  }
};

// Get role by ID with permissions
exports.getRoleById = async (req, res) => {
  try {
    const { id } = req.params;

    const role = await Role.findByPk(id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          attributes: ["id", "resource", "action", "description"],
          through: { attributes: [] },
        },
      ],
    });

    if (!role) {
      return res.status(404).json({
        code: 404,
        message: "Role not found",
        success: false,
      });
    }

    res.json({
      code: 200,
      message: "Role retrieved successfully",
      data: role,
      success: true,
    });
  } catch (error) {
    console.error("Error fetching role:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to fetch role",
      error: error.message,
      success: false,
    });
  }
};

// Create new permission
exports.createPermission = async (req, res) => {
  try {
    const { resource, action, description } = req.body;

    // Check if permission already exists
    const existingPermission = await Permission.findOne({
      where: { resource, action },
    });
    if (existingPermission) {
      return res.status(400).json({
        code: 400,
        message: "Permission with this resource and action already exists",
        success: false,
      });
    }

    const newPermission = await Permission.create({
      resource,
      action,
      description,
    });

    res.status(201).json({
      code: 201,
      message: "Permission created successfully",
      data: newPermission,
      success: true,
    });
  } catch (error) {
    console.error("Error creating permission:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to create permission",
      error: error.message,
      success: false,
    });
  }
};

// Update permission
exports.updatePermission = async (req, res) => {
  try {
    const { id } = req.params;
    const { resource, action, description } = req.body;

    const permission = await Permission.findByPk(id);
    if (!permission) {
      return res.status(404).json({
        code: 404,
        message: "Permission not found",
        success: false,
      });
    }

    // Check if resource/action combination already exists
    if (
      (resource && resource !== permission.resource) ||
      (action && action !== permission.action)
    ) {
      const existingPermission = await Permission.findOne({
        where: {
          resource: resource || permission.resource,
          action: action || permission.action,
        },
      });
      if (existingPermission && existingPermission.id !== parseInt(id)) {
        return res.status(400).json({
          code: 400,
          message: "Permission with this resource and action already exists",
          success: false,
        });
      }
    }

    // Update permission fields
    if (resource !== undefined) permission.resource = resource;
    if (action !== undefined) permission.action = action;
    if (description !== undefined) permission.description = description;

    await permission.save();

    res.json({
      code: 200,
      message: "Permission updated successfully",
      data: permission,
      success: true,
    });
  } catch (error) {
    console.error("Error updating permission:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to update permission",
      error: error.message,
      success: false,
    });
  }
};

// Delete permission
exports.deletePermission = async (req, res) => {
  try {
    const { id } = req.params;

    const permission = await Permission.findByPk(id);
    if (!permission) {
      return res.status(404).json({
        code: 404,
        message: "Permission not found",
        success: false,
      });
    }

    // Check if permission is assigned to any roles
    const rolesWithPermission = await Role.count({
      include: [
        {
          model: Permission,
          as: "permissions",
          where: { id },
        },
      ],
    });

    if (rolesWithPermission > 0) {
      return res.status(400).json({
        code: 400,
        message: "Cannot delete permission that is assigned to roles",
        success: false,
      });
    }

    await permission.destroy();

    res.json({
      code: 200,
      message: "Permission deleted successfully",
      data: { permissionId: id },
      success: true,
    });
  } catch (error) {
    console.error("Error deleting permission:", error);
    res.status(500).json({
      code: 500,
      message: "Failed to delete permission",
      error: error.message,
      success: false,
    });
  }
};
