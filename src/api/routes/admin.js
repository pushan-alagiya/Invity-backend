const express = require("express");
const router = express.Router();
const auth = require("../../middleware/auth");
const adminController = require("../controllers/admin");

// Test endpoint (before auth middleware)
router.get("/test", adminController.testAdmin);

// Protected admin routes
router.use(auth);

// Dashboard statistics
router.get("/stats", adminController.getStats);
router.get("/activity", adminController.getActivity);
router.get("/health", adminController.getHealth);

// User management routes
router.get("/users/stats", adminController.getUserStats);
router.get("/users", adminController.getUsers);
router.get("/users/:id", adminController.getUserById);
router.put("/users/:id/status", adminController.updateUserStatus);
router.put("/users/:id/role", adminController.updateUserRole);
router.put("/users/:id", adminController.updateUser);
router.delete("/users/:id", adminController.deleteUser);
router.get("/roles", adminController.getRoles);

// Roles & Permissions management routes
router.get("/roles/stats", adminController.getRoleStats);
router.post("/roles", adminController.createRole);
router.get("/roles/:id", adminController.getRoleById);
router.put("/roles/:id", adminController.updateRole);
router.delete("/roles/:id", adminController.deleteRole);

// Permissions management routes
router.get("/permissions", adminController.getPermissions);
router.post("/permissions", adminController.createPermission);
router.put("/permissions/:id", adminController.updatePermission);
router.delete("/permissions/:id", adminController.deletePermission);

module.exports = router;
