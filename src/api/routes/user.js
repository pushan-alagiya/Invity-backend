const app = require("express").Router();
const { validate } = require("express-validation");
const { CreateUser } = require("../validations/user");
const controller = require("../controllers/user");
const auth = require("../../middleware/auth");
const multer = require("multer");

// Configure multer for /import-users to save files in /uploads
const uploadToDisk = multer({
  limits: {
    fileSize: 2 * 1024 * 1024, // Limit file size to 2 MB
  },
  dest: "uploads/", // Store files in this directory
});

// Configure multer for other routes to use memory storage
const uploadToMemory = multer({
  limits: {
    fileSize: 2 * 1024 * 1024, // Limit file size to 2 MB
  },
  storage: multer.memoryStorage(), // Store files in memory
});

// Admin routes
app.post("/admin/create", auth, controller.adminCreateUser);

module.exports = app;
