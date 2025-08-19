const app = require("express").Router();
const { validate } = require("express-validation");
const { AddGuest, UpdateGuestPosition } = require("../validations/guest");
const controller = require("../controllers/guest");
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

// Update guest position
app.put("/update-position/:id", auth, controller.updateGuestPosition);

// Add project guests
app.post("/:id", auth, validate(AddGuest), controller.addGuest);

// Get all project guests
app.get("/:id", auth, controller.getGuests);

// Get project guests Logs
app.get("/logs/:id", auth, controller.getGuestLogs);

// Delete a project
app.delete("/:id/:guestId", auth, controller.removeGuest);

// Update a project guest
app.put("/:id/:guestId", auth, controller.updateGuest);

// Import guest from JSON contacts data
app.post("/import-vcf-or-csv/:id", auth, controller.importGuestFromVcforCSV);

module.exports = app;
