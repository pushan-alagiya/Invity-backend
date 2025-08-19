const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs");

// ============ Load the models ============

const { sequelize } = require("../../models");
const { Op, fn, col, literal, where } = require("sequelize");

const {
  User,
  UserRole,
  Session,
  Role,
  Permission,
  RolePermission,
  UserChangeLog,
  UserChangeLogDetail,
} = require("../../models");

// ============ Load the helpers ============

const {
  OK,
  BAD_REQUEST,
  USER_ROLE,
  RECORDS_FOUND,
  NOT_ACCESS,
  DUPLICATE_ERROR,
  RECORD_CREATED,
  RECORD_UPDATED,
  RECORD_DELETED,
  USER_NOT_FOUND,
  USER_ID_REQUIRED,
  USER_LOGIN,
  INVALID_CREDENTIALS,
} = require("../../helpers/constants");

const {
  JWT_SECRET,
  JWT_EXPIRESIN,
  env,
  FRONTEND_BASE_URL,
} = require("../../config/envVars");

const { ErrorHandler } = require("../../helpers/errorHandler");
const APIError = require("../../helpers/apiError");
const { useFilter } = require("../../helpers/pagination");
const logger = require("../../config/logger");
const { sendEmail } = require("../../utils/emails/nodemailer");
const { changeLog } = require("../../utils/helper");
const { addUserWithLogs } = require("./user");
const { getRoles } = require("../../utils/helper");

// ============ Functions ==============

// ============ Controllers ============

// ============ Auth ============

// Register a new user
exports.register = async (req, res, next) => {
  const transaction = await sequelize.transaction(); // Start the transaction

  try {
    const {
      name,
      email,
      password,
      phone_number,
      address,
      city,
      state,
      zip_code,
      office_phone,
      company_id,
      channel_id,
    } = req?.body;

    // Check for duplicate user
    const isUserExists = await User.findOne(
      {
        where: {
          email: email.toLowerCase(),
          deleted_at: null,
        },
      },
      { transaction }
    );

    if (isUserExists) {
      const ApiError = new APIError(DUPLICATE_ERROR, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const addUser = await addUserWithLogs(
      {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        phone_number,
        address,
        city,
        state,
        zip_code,
        office_phone,
        company_id,
        channel_id,
        is_verified: true,
      },
      req,
      {
        activity: "account_creation",
        description: "User registered successfully",
      },
      transaction
    );

    // Assign default USER role
    let defaultRole = null;
    let roles = ["USER"];
    let permissions = [];

    try {
      // Find the USER role
      defaultRole = await Role.findOne({
        where: { role_name: "USER" },
        transaction,
      });

      console.log(
        "Default role found:",
        defaultRole ? defaultRole.role_name : "Not found"
      );

      if (defaultRole) {
        // Create user-role relationship
        await UserRole.create(
          {
            user_id: addUser.id,
            role_id: defaultRole.id,
          },
          { transaction }
        );

        console.log("User-role relationship created");

        // Get user with roles and permissions
        const userWithRoles = await User.findByPk(addUser.id, {
          include: [
            {
              model: Role,
              as: "roles",
              include: [
                {
                  model: Permission,
                  as: "permissions",
                  through: { attributes: [] },
                },
              ],
            },
          ],
          transaction,
        });

        if (userWithRoles && userWithRoles.roles) {
          roles = userWithRoles.roles.map((role) => role.role_name);
          permissions = userWithRoles.roles.flatMap((role) =>
            role.permissions.map((permission) => ({
              resource: permission.resource,
              action: permission.action,
              description: permission.description,
            }))
          );
          console.log(
            "Roles and permissions fetched:",
            roles,
            permissions.length
          );
        }
      } else {
        console.log("USER role not found in database");
      }
    } catch (error) {
      console.error("Role/permission error:", error.message);
      logger.warn("Role/permission tables not found, using default values");
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: addUser.id,
        email: addUser.email,
        role: defaultRole ? defaultRole.role_name : "USER",
      },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRESIN,
      }
    );

    // Create session
    await Session.create(
      {
        user_id: addUser.id,
        token: token,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      },
      { transaction }
    );

    // If everything succeeds, commit the transaction
    await transaction.commit();

    // Return the response
    return res.status(OK).json({
      data: {
        user: {
          id: addUser.id,
          name: addUser.name,
          email: addUser.email,
          channel_id: addUser.channel_id,
          roles: roles,
          permissions: permissions,
        },
        token,
      },
      code: OK,
      message: RECORD_CREATED,
      success: true,
    });
  } catch (error) {
    // Rollback the transaction if any error occurs
    await transaction.rollback();
    return next(error); // Pass the error to the error handler
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req?.body;

    console.log("Login attempt for email:", email);

    let isUserExists = await User.findOne({
      where: { email: email.toLowerCase(), deleted_at: null },
      attributes: [
        "id",
        "name",
        "email",
        "password",
        "profile_picture",
        "status",
      ],
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "role_name", "is_premium"],
          through: { attributes: [] },
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["resource", "action", "description"],
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    console.log("User found:", isUserExists ? "Yes" : "No");

    if (!isUserExists) {
      const ApiError = new APIError(INVALID_CREDENTIALS, null, BAD_REQUEST);
      return ErrorHandler(ApiError, req, res, next);
    } else {
      isUserExists = isUserExists.toJSON();

      if (password) {
        const isPasswordValid = await bcrypt.compare(
          password,
          isUserExists.password
        );
        console.log("Password valid:", isPasswordValid);

        if (!isPasswordValid) {
          const ApiError = new APIError(INVALID_CREDENTIALS, null, BAD_REQUEST);
          return ErrorHandler(ApiError, req, res, next);
        }
      }

      let token = jwt.sign(
        {
          id: isUserExists.id,
          email: isUserExists.email,
        },
        JWT_SECRET,
        {
          expiresIn: JWT_EXPIRESIN,
        }
      );

      let roles = isUserExists.roles.map((role) => {
        return {
          id: role.id,
          role_name: role.role_name,
          is_premium: role.is_premium,
        };
      });
      let permissions = isUserExists.roles[0].permissions;

      try {
        // Try to create session
        await Session.create({
          user_id: isUserExists.id,
          token: token,
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
        });
        console.log("Session created successfully");
      } catch (sessionError) {
        console.error("Session creation error:", sessionError);
        // Continue without session for now
      }

      delete isUserExists.password;

      return res.status(OK).json({
        data: {
          user: {
            ...isUserExists,
            roles: roles,
            permissions: permissions,
          },
          token,
        },
        code: OK,
        message: USER_LOGIN,
        success: true,
      });
    }
  } catch (error) {
    console.error("Login error:", error);
    return next(error);
  }
};
