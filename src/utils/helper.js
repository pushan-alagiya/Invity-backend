const { thirdPartyErrorHandler } = require("../helpers/errorHandler");
const Models = require("../models");

module.exports.changeLog = async (changeLogData = {}) => {
  const {
    log_form,
    changed_by,
    old_object,
    new_object,
    req,
    user_id,
    activity,
    description,
    transaction,
  } = changeLogData;

  try {
    if (changeLogData && Object.keys(changeLogData).length > 0) {
      let changes = [];
      Object.keys(new_object).forEach((key) => {
        if (!(key in old_object)) {
          if (new_object[key] !== "") {
            changes.push({
              field: key,
              old_value: "",
              new_value: new_object[key],
            });
          }
        } else if (old_object[key] !== new_object[key]) {
          changes.push({
            field: key,
            old_value: old_object[key],
            new_value: new_object[key],
          });
        }
      });

      if (changes.length) {
        if (log_form === "user") {
          const channel_id = req?.body?.channel_id || req?.user?.channel?.id;

          const adChangelog = await Models.UserChangeLog.create(
            {
              user_id,
              changed_by,
              activity,
              description,
              channel_id,
            },
            { transaction }
          );

          changes = changes.map((obj) => {
            return { ...obj, change_log_id: adChangelog?.dataValues.user_id };
          });

          await Models.UserChangeLogDetail.bulkCreate(changes, {
            transaction,
          });
        }
      }
    }
    return true;
  } catch (error) {
    thirdPartyErrorHandler("changeLog", error);
    throw error;
  }
};

module.exports.generatePassword = () => {
  const upperCaseChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowerCaseChars = "abcdefghijklmnopqrstuvwxyz";
  const digits = "0123456789";
  const specialChars = "$@#";

  // Ensure at least one of each required character
  let password = [
    upperCaseChars[Math.floor(Math.random() * upperCaseChars.length)],
    lowerCaseChars[Math.floor(Math.random() * lowerCaseChars.length)],
    digits[Math.floor(Math.random() * digits.length)],
    specialChars[Math.floor(Math.random() * specialChars.length)],
  ];

  // Fill the rest of the password with random characters
  const allChars = upperCaseChars + lowerCaseChars + digits + specialChars;
  while (password.length < 7) {
    password.push(allChars[Math.floor(Math.random() * allChars.length)]);
  }

  // Shuffle the password to ensure randomness
  password = password.sort(() => Math.random() - 0.5).join("");

  return password;
};

module.exports.getRoles = async () => {
  try {
    const roles = await Models.Role.findAll({
      attributes: ["id", "role_name"],
    });

    return roles;
  } catch (error) {
    thirdPartyErrorHandler("getRoles", error);
    throw error;
  }
};
