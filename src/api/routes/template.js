const express = require("express");
const app = express();
const controller = require("../controllers/template");
const auth = require("../../middleware/auth");

// Get recent 3 templates for a project (more specific route first)
app.get(
  "/project/:project_id/recent",
  auth,
  controller.getRecentProjectTemplates
);

// Get all templates for an event (more specific route first)
app.get("/event/:event_id", auth, controller.getEventTemplates);

// Set template as default (more specific route first)
app.patch("/:template_id/set-default", auth, controller.setDefaultTemplate);

// Create a new template
app.post("/", auth, controller.createTemplate);

// Get a specific template
app.get("/:template_id", auth, controller.getTemplate);

// Update a template
app.put("/:template_id", auth, controller.updateTemplate);

// Delete a template
app.delete("/:template_id", auth, controller.deleteTemplate);

module.exports = app;
