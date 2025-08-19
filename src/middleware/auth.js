const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/envVars");
const {
  User,
  Role,
  Permission,
  UserRole,
  RolePermission,
} = require("../models");
const { ErrorHandler } = require("../helpers/errorHandler");
const APIError = require("../helpers/apiError");
const { UNAUTHORIZED, USER_NOT_FOUND } = require("../helpers/constants");

const Models = {
  User,
  Role,
  Permission,
  UserRole,
  RolePermission,
};

module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      const ApiError = new APIError("No token provided", null, UNAUTHORIZED);
      return ErrorHandler(ApiError, req, res, next);
    }

    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        const ApiError = new APIError("Invalid token", null, UNAUTHORIZED);
        return ErrorHandler(ApiError, req, res, next);
      } else {
        let user = await Models.User.findOne({
          where: {
            id: decoded.id,
            deleted_at: null,
          },
          attributes: [
            "id",
            "name",
            "email",
            "phone_number",
            "profile_picture",
            "status",
          ],
          include: [
            {
              model: Models.Role,
              as: "roles",
              include: [
                {
                  model: Models.Permission,
                  as: "permissions",
                  through: { attributes: [] },
                },
              ],
            },
          ],
        });

        if (!user || user?.status !== "active") {
          const ApiError = new APIError(USER_NOT_FOUND, null, UNAUTHORIZED);
          return ErrorHandler(ApiError, req, res, next);
        }

        user = user.toJSON();
        req.user = user;

        next();
      }
    });
  } catch (err) {
    next(err);
  }
};
