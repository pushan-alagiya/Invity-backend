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
  USER_CREATION_FAILED,
} = require("../../helpers/constants");
const { ErrorHandler } = require("../../helpers/errorHandler");
const APIError = require("../../helpers/apiError");
const { useFilter } = require("../../helpers/pagination");
const logger = require("../../config/logger");
const { sendEmail } = require("../../utils/emails/nodemailer");
const { AWS_BUCKET, AWS_REGION } = require("../../config/envVars");
const { changeLog } = require("../../utils/helper");

// ============ Functions ==============

// add user with logs
module.exports.addUserWithLogs = async (
  body = {},
  req = {},
  change_logs = {},
  transaction
) => {
  const transactionOptions = { transaction };
  try {
    const existUser = await User.findOne(
      {
        where: {
          email: body?.email,
        },
        attributes: [
          "id",
          "name",
          "email",
          "phone_number",
          "status",
          "created_at",
          "updated_at",
          "deleted_at",
        ],
      },
      transactionOptions
    );

    if (!existUser) {
      // Password is already hashed when passed to this function
      const userData = await User.create(body, transactionOptions);

      if (userData) {
        await changeLog({
          log_form: "user",
          user_id: userData?.id,
          changed_by: req?.user?.id || 0,
          old_object: {},
          new_object: userData.toJSON(),
          req,
          activity: change_logs?.activity,
          description: change_logs?.description,
          transaction,
        });

        return userData;
      } else {
        const ApiError = new APIError(USER_CREATION_FAILED, null, BAD_REQUEST);
        throw ApiError;
      }
    } else {
      const ApiError = new APIError(DUPLICATE_ERROR, null, BAD_REQUEST);
      throw ApiError;
    }
  } catch (error) {
    logger.error(
      `${req?.ip} - ${req?.method} - ${req?.originalUrl} - ${
        error?.status || 500
      } - ${error?.message} - ${error?.stack}`
    );
    throw error;
  }
};

// ============ Controllers ============

// create user
module.exports.createUser = async (req, res, next) => {
  const transaction = await sequelize.transaction(); // Start the transaction

  try {
    const {
      name,
      email,
      phone_number,
      address,
      city,
      state,
      zip_code,
      office_phone,
      company_id,
      channel_id,
    } = req.body;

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

    const tempPassword = generatePassword() || "ranDom@6532";
    // Create new user
    const adUser = await this.addUserWithLogs(
      {
        name,
        email: email.toLowerCase(),
        phone_number,
        address,
        city,
        state,
        zip_code,
        office_phone,
        password: tempPassword,
        company_id,
        channel_id,
        is_verified: true,
      },
      req,
      {
        activity: "account_creation",
        description: "User created by admin",
      },
      transaction
    );

    if (adUser) {
      logger.info("User created: " + adUser.name + "(" + adUser.id + ")");

      // Send welcome email with temporary password
      const templateInfo = {
        template_name: "sendPassword",
        template_data: {
          name: adUser.name,
          temp_password: tempPassword,
          login_url: `${FRONTEND_BASE_URL}/login`,
        },
        to: adUser.email,
        subject: "Welcome to Invity - Your Account Details",
      };

      try {
        const result = await sendEmail(templateInfo);
        logger.info(result.msg);
      } catch (emailError) {
        logger.error(
          "Failed to send email to user: " +
            adUser.name +
            "(" +
            adUser.id +
            ")" +
            emailError.message
        );
      }

      await transaction.commit();
      return res.status(OK).json({
        data: true,
        code: OK,
        message: RECORD_CREATED,
        success: true,
      });
    }
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

// Admin create user (for admin panel)
module.exports.adminCreateUser = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      name,
      email,
      phone_number,
      password,
      status = "active",
      is_verified = false,
      roleId,
    } = req.body;

    // Check for duplicate user
    const isUserExists = await User.findOne({
      where: {
        email: email.toLowerCase(),
        deleted_at: null,
      },
    });

    if (isUserExists) {
      await transaction.rollback();
      return res.status(400).json({
        code: 400,
        message: "User with this email already exists",
        success: false,
      });
    }

    // Hash password if provided, otherwise generate a random one
    let hashedPassword;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 12);
    } else {
      const tempPassword = Math.random().toString(36).slice(-8) + "A1!";
      hashedPassword = await bcrypt.hash(tempPassword, 12);
    }

    // Create new user
    const newUser = await User.create(
      {
        name,
        email: email.toLowerCase(),
        phone_number,
        password: hashedPassword,
        status,
        is_verified,
      },
      { transaction }
    );

    // Assign role if roleId is provided
    if (roleId) {
      const role = await Role.findByPk(roleId);
      if (role) {
        await newUser.setRoles([role], { transaction });
      }
    }

    await transaction.commit();

    return res.status(200).json({
      code: 200,
      message: "User created successfully",
      data: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone_number: newUser.phone_number,
        status: newUser.status,
        is_verified: newUser.is_verified,
      },
      success: true,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(`Admin create user error: ${error.message}`);
    return res.status(500).json({
      code: 500,
      message: "Failed to create user",
      error: error.message,
      success: false,
    });
  }
};
