const { User, UserRole, Role } = require("../models");

async function assignAdminRole() {
  try {
    console.log("Assigning ADMIN role to admin user...");
    
    // Find admin user
    const adminUser = await User.findOne({
      where: { email: "admin@invity.com" }
    });
    
    if (!adminUser) {
      console.log("Admin user not found");
      return;
    }
    
    console.log("Found admin user:", adminUser.email, "ID:", adminUser.id);
    
    // Find ADMIN role
    const adminRole = await Role.findOne({
      where: { role_name: "ADMIN" }
    });
    
    if (!adminRole) {
      console.log("ADMIN role not found");
      return;
    }
    
    console.log("Found ADMIN role:", adminRole.role_name, "ID:", adminRole.id);
    
    // Check if user already has admin role
    const existingUserRole = await UserRole.findOne({
      where: {
        user_id: adminUser.id,
        role_id: adminRole.id
      }
    });
    
    if (existingUserRole) {
      console.log("User already has ADMIN role");
      return;
    }
    
    // Assign admin role
    await UserRole.create({
      user_id: adminUser.id,
      role_id: adminRole.id
    });
    
    console.log("Successfully assigned ADMIN role to user");
    
    // Verify
    const userRoles = await UserRole.findAll({
      where: { user_id: adminUser.id }
    });
    
    console.log("User now has roles:");
    for (const userRole of userRoles) {
      const role = await Role.findByPk(userRole.role_id);
      console.log("-", role.role_name);
    }
    
  } catch (error) {
    console.error("Error:", error);
  }
}

assignAdminRole()
  .then(() => {
    console.log("Done");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed:", error);
    process.exit(1);
  });




