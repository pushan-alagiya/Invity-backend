const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer();
const {
  getAuthParams,
  generateTransformationUrl,
  processAITransformation,
  getAvailableOperations,
  testSignature,
  listUploadedImages,
  uploadFile,
} = require("../controllers/imagekit");

// Get ImageKit authentication parameters for file upload
router.post("/auth-params", getAuthParams);

// Test signature generation
router.post("/test-signature", testSignature);

// Generate transformation URL for ImageKit images
router.post("/transform", generateTransformationUrl);

// Process AI transformation for images
router.post("/ai-transform", processAITransformation);

// Get available AI transformation operations
router.get("/operations", getAvailableOperations);

// List uploaded images from ImageKit
router.get("/uploaded-images", listUploadedImages);

// Upload file to ImageKit
router.post("/upload", upload.single("file"), uploadFile);

module.exports = router;
