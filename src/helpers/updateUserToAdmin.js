const { User, UserRole, Role } = require("../models");

async function updateUserToAdmin() {
  try {
    // Find the admin user
    const adminUser = await User.findOne({
      where: { email: "admin@invity.com" }
    });

    if (!adminUser) {
      console.log("Admin user not found. Please create one first.");
      return;
    }

    console.log("Found user:", adminUser.email, "ID:", adminUser.id);

    // Check if admin role exists, if not create it
    let adminRole = await Role.findOne({ where: { role_name: "ADMIN" } });
    if (!adminRole) {
      adminRole = await Role.create({
        role_name: "ADMIN",
        description: "Administrator role with full access"
      });
      console.log("Created ADMIN role");
    }

    console.log("Found admin role:", adminRole.role_name, "ID:", adminRole.id);

    // Check if user already has admin role
    const existingUserRole = await UserRole.findOne({
      where: {
        user_id: adminUser.id,
        role_id: adminRole.id
      }
    });

    if (existingUserRole) {
      console.log("User already has admin role");
      return;
    }

    // Assign admin role to user
    await UserRole.create({
      user_id: adminUser.id,
      role_id: adminRole.id
    });

    console.log("Successfully assigned ADMIN role to user:", adminUser.email);

    // Verify the update
    const updatedUser = await User.findOne({
      where: { email: "admin@invity.com" },
      include: [{ model: UserRole, as: "userRoles" }]
    });

    console.log("Updated user roles:", updatedUser.userRoles.map(ur => ur.role));

  } catch (error) {
    console.error("Error updating user to admin:", error);
    throw error;
  }
}

// Run the function if this file is executed directly
if (require.main === module) {
  updateUserToAdmin()
    .then(() => {
      console.log("User to admin update completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Failed to update user to admin:", error);
      process.exit(1);
    });
}

module.exports = { updateUserToAdmin };
