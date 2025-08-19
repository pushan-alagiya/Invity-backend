const { OK } = require("../../helpers/constants");
const { User, Role } = require("../../models");

module.exports.test = async (req, res, next) => {
  try {
    return res.status(OK).json({
      data: "Hello",
      code: OK,
      success: true,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports.adminTest = async (req, res, next) => {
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

    return res.status(OK).json({
      success: true,
      message: "Admin test completed",
      data: {
        userFound: !!user,
        roles: user?.roles?.map((r) => r.role_name) || [],
        isAdmin: isAdmin,
      },
      code: OK,
    });
  } catch (error) {
    console.error("Error in admin test:", error);
    return next(error);
  }
};
