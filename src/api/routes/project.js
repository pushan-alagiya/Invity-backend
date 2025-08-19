const app = require("express").Router();
const { validate } = require("express-validation");
const { CreateProject, UpdateProject } = require("../validations/project");
const controller = require("../controllers/project");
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

// Create a new project
app.post("/", auth, validate(CreateProject), controller.createProject);

// Get all projects
app.get("/", auth, controller.getProjects);

// Get recent projects
app.get("/recent", auth, controller.getRecentProjects);

// Update Project
app.put("/:id", auth, validate(UpdateProject), controller.updateProject);

// Delete a project
app.delete("/:id", auth, controller.deleteProject);

// Get Project Details
app.get("/:id", auth, controller.getProjectDetails);

module.exports = app;
