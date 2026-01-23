const bcrypt = require("bcrypt");
const { User, UserRole, Role } = require("../models");

async function createAdminUser() {
  try {
    // Check if admin role exists, if not create it
    let adminRole = await Role.findOne({ where: { role: "ADMIN" } });
    if (!adminRole) {
      adminRole = await Role.create({
        role: "ADMIN",
        description: "Administrator role with full access"
      });
      console.log("Created ADMIN role");
    }

    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      where: { email: "admin@invity.com" },
      include: [{ model: UserRole, as: "userRoles" }]
    });

    if (existingAdmin) {
      console.log("Admin user already exists:", existingAdmin.email);
      return existingAdmin;
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash("admin123", 10);
    const adminUser = await User.create({
      name: "Admin User",
      email: "admin@invity.com",
      password: hashedPassword,
      is_verified: true,
      status: "active"
    });

    // Assign admin role
    await UserRole.create({
      user_id: adminUser.id,
      role_id: adminRole.id
    });

    console.log("Admin user created successfully:");
    console.log("Email: admin@invity.com");
    console.log("Password: admin123");
    console.log("User ID:", adminUser.id);

    return adminUser;
  } catch (error) {
    console.error("Error creating admin user:", error);
    throw error;
  }
}

// Run the function if this file is executed directly
if (require.main === module) {
  createAdminUser()
    .then(() => {
      console.log("Admin user setup completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Failed to create admin user:", error);
      process.exit(1);
    });
}

module.exports = { createAdminUser };




