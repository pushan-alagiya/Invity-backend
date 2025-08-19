const app = require("express").Router();
const { validate } = require("express-validation");
const { CreateEvent, UpdateEvent } = require("../validations/event");
const controller = require("../controllers/events");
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

// Create a new event
app.post("/:projectId", auth, validate(CreateEvent), controller.createEvent);

// Get all events
app.get("/:projectId", auth, controller.getEvents);

// Get recent projects
app.get("/recent/:projectId", auth, controller.getRecentEvents);

// Update Project
app.put("/:id", auth, validate(UpdateEvent), controller.updateEvent);

// Delete a project
app.delete("/:id", auth, controller.deleteEvent);

// Get Project Details
app.get("/details/:id", auth, controller.getEventDetails);

// Add guest to the event
app.post("/add-event-guest/:guestId", auth, controller.addGuestToEvent);

// Remove guest from the event
app.post("/remove-event-guest/:guestId", auth, controller.removeGuestFromEvent);

// Get all guests
app.get("/:id/get-event-guests", auth, controller.getEventGuests);

// Update event expected members
app.post(
  "/update-event-expected-members/:id",
  auth,
  controller.updateEventExpectedMembers
);

// Generate PDF report for event guests
app.post(
  "/:id/generate-guest-report",
  auth,
  controller.generateEventGuestReportPDF
);

// Send invitations to all event guests
app.post("/:eventId/send-invitations", auth, controller.sendInvitations);

// Confirm invitation (public route - no auth required)
app.get("/confirm-invitation", controller.confirmInvitation);

// Decline invitation (public route - no auth required)
app.get("/decline-invitation", controller.declineInvitation);

// Download PDF file
app.get("/download-pdf/:filename", auth, controller.downloadPDF);

module.exports = app;
