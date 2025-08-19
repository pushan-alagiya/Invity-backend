"use strict";

const express = require("express");
const router = express.Router();
const auth = require("../../middleware/auth");
const projectAccessController = require("../controllers/projectAccess");

// Grant project access to a user
router.post("/grant", auth, projectAccessController.grantProjectAccess);

// Generate access link
router.post("/generate-link", auth, projectAccessController.generateAccessLink);

// Get all access links for a project
router.get("/links/:projectId", auth, projectAccessController.getAccessLinks);

// Revoke access link
router.delete(
  "/revoke-link/:linkId",
  auth,
  projectAccessController.revokeAccessLink
);

// Join project via access link
router.post(
  "/join/:accessCode",
  auth,
  projectAccessController.joinProjectViaLink
);

// Get all users with access to a project
router.get("/users/:projectId", auth, projectAccessController.getProjectUsers);

// Get current user's access level for a project
router.get(
  "/my-access/:projectId",
  auth,
  projectAccessController.getMyProjectAccess
);

// Update project access permission level
router.put("/update", auth, projectAccessController.updateProjectAccess);

// Revoke project access from a user
router.delete(
  "/revoke/:projectId/:userId",
  auth,
  projectAccessController.revokeProjectAccess
);

module.exports = router;
