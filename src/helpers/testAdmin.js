const { User, UserRole, Role } = require("../models");

async function testAdmin() {
  try {
    console.log("Testing admin user setup...");
    
    // Check existing roles
    console.log("1. Checking existing roles...");
    const roles = await Role.findAll();
    console.log("Existing roles:", roles.map(r => ({ id: r.id, name: r.role_name })));
    
    // Check existing users
    console.log("2. Checking existing users...");
    const users = await User.findAll();
    console.log("Existing users:", users.map(u => ({ id: u.id, email: u.email })));
    
    // Check admin user specifically
    console.log("3. Checking admin user...");
    const adminUser = await User.findOne({
      where: { email: "admin@invity.com" }
    });
    
    if (adminUser) {
      console.log("✓ Admin user found:", adminUser.email, "ID:", adminUser.id);
      
      // Check user roles
      const userRoles = await UserRole.findAll({
        where: { user_id: adminUser.id }
      });
      console.log("User roles:", userRoles.map(ur => ur.role_id));
      
      // Get role details
      for (const userRole of userRoles) {
        const role = await Role.findByPk(userRole.role_id);
        console.log("Role:", role.role_name);
      }
    } else {
      console.log("✗ Admin user not found");
    }
    
  } catch (error) {
    console.error("Error in test:", error);
  }
}

// Run the function
testAdmin()
  .then(() => {
    console.log("Test completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
