const imagekitService = require("../../utils/imagekit");
const APIError = require("../../helpers/apiError");
const logger = require("../../config/logger");

/**
 * Upload file to ImageKit
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new APIError("No file uploaded", 400);
    }

    const file = req.file;
    console.log("Uploading file to ImageKit:", file.originalname);

    // Upload to ImageKit
    const result = await imagekitService.uploadFile(file);

    res.status(200).json({
      success: true,
      message: "File uploaded successfully to ImageKit",
      data: {
        fileId: result.fileId,
        name: result.name,
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        size: result.size,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
        type: result.type,
        path: result.filePath,
      },
    });
  } catch (error) {
    logger.error("Error uploading file to ImageKit:", error);
    next(error);
  }
};

/**
 * Get ImageKit authentication parameters for file upload
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const getAuthParams = async (req, res, next) => {
  try {
    // No need for fileName with SDK
    const authParams = imagekitService.getAuthParams();
    res.status(200).json({
      success: true,
      message: "ImageKit authentication parameters generated successfully",
      data: authParams,
    });
  } catch (error) {
    logger.error("Error generating ImageKit auth params:", error);
    next(error);
  }
};

/**
 * Generate transformation URL for ImageKit images
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const generateTransformationUrl = async (req, res, next) => {
  try {
    const { imageUrl, transformation } = req.body;

    if (!imageUrl || !transformation) {
      throw new APIError("Image URL and transformation are required", 400);
    }

    if (!imagekitService.isImageKitUrl(imageUrl)) {
      throw new APIError("URL is not from ImageKit", 400);
    }

    const transformedUrl = imagekitService.generateTransformationUrl(
      imageUrl,
      transformation
    );

    res.status(200).json({
      success: true,
      message: "Transformation URL generated successfully",
      data: {
        originalUrl: imageUrl,
        transformedUrl,
        transformation,
      },
    });
  } catch (error) {
    logger.error("Error generating transformation URL:", error);
    next(error);
  }
};

/**
 * Process AI transformation for images
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const processAITransformation = async (req, res, next) => {
  try {
    const { imageUrl, operation, prompt } = req.body;

    if (!imageUrl || !operation) {
      throw new APIError("Image URL and operation are required", 400);
    }

    // Get transformation parameters
    const transformation = imagekitService.getTransformationParams(
      operation,
      prompt
    );

    if (!transformation) {
      throw new APIError("Invalid operation type", 400);
    }

    // If image is not from ImageKit, upload it first
    let imageKitUrl = imageUrl;
    if (!imagekitService.isImageKitUrl(imageUrl)) {
      console.log("Image is not from ImageKit, uploading first...");
      imageKitUrl = await imagekitService.uploadImageFromUrl(imageUrl);
    }

    // Generate transformation URL
    const transformedUrl = imagekitService.generateTransformationUrl(
      imageKitUrl,
      transformation
    );

    res.status(200).json({
      success: true,
      message: "AI transformation processed successfully",
      data: {
        originalUrl: imageUrl,
        imageKitUrl: imageKitUrl,
        transformedUrl,
        operation,
        prompt: prompt || null,
      },
    });
  } catch (error) {
    logger.error("Error processing AI transformation:", error);
    next(error);
  }
};

/**
 * Get available AI transformation operations
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const getAvailableOperations = async (req, res, next) => {
  try {
    const operations = [
      {
        id: "remove-bg-dotbg",
        name: "Remove Background (DotBG)",
        description: "Remove background using DotBG service",
        category: "background",
      },
      {
        id: "remove-bg-bgremove",
        name: "Remove Background (BGRemove)",
        description: "Remove background using BGRemove service",
        category: "background",
      },
      {
        id: "drop-shadow",
        name: "Drop Shadow",
        description: "Add realistic drop shadow to image",
        category: "effects",
      },
      {
        id: "retouch",
        name: "Retouch",
        description: "AI-powered image retouching",
        category: "enhancement",
      },
      {
        id: "upscale",
        name: "Upscale",
        description: "Enhance image quality and resolution",
        category: "enhancement",
      },
      {
        id: "variation",
        name: "Generate Variation",
        description: "Generate variations of the image",
        category: "generation",
      },
      {
        id: "face-crop",
        name: "Face Crop",
        description: "Crop image to focus on faces",
        category: "crop",
      },
      {
        id: "smart-crop",
        name: "Smart Crop",
        description: "Intelligent cropping based on content",
        category: "crop",
      },
      {
        id: "change-bg",
        name: "Change Background",
        description: "Replace background with AI-generated content",
        category: "background",
        requiresPrompt: true,
      },
      {
        id: "edit-image",
        name: "Edit Image",
        description: "Edit image based on text prompt",
        category: "editing",
        requiresPrompt: true,
      },
      {
        id: "generative-fill",
        name: "Generative Fill",
        description: "Fill areas with AI-generated content",
        category: "generation",
        requiresPrompt: true,
      },
    ];

    res.status(200).json({
      success: true,
      message: "Available operations retrieved successfully",
      data: operations,
    });
  } catch (error) {
    logger.error("Error getting available operations:", error);
    next(error);
  }
};

/**
 * Test signature generation
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const testSignature = async (req, res, next) => {
  try {
    const { fileName } = req.body;
    const authParams = imagekitService.getAuthParams(fileName || "test.jpg");

    res.status(200).json({
      success: true,
      message: "Signature test",
      data: authParams,
    });
  } catch (error) {
    logger.error("Error testing signature:", error);
    next(error);
  }
};

/**
 * List uploaded images from ImageKit
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const listUploadedImages = async (req, res, next) => {
  try {
    const {
      limit = 20,
      path = "/wedding-editor/",
      searchQuery = "",
      page = 1,
    } = req.query;

    const images = await imagekitService.listUploadedImages({
      limit: parseInt(limit),
      path,
      searchQuery,
      page: parseInt(page),
    });

    res.status(200).json({
      success: true,
      message: "Uploaded images retrieved successfully",
      data: images,
    });
  } catch (error) {
    logger.error("Error listing uploaded images:", error);
    next(error);
  }
};

module.exports = {
  uploadFile,
  getAuthParams,
  generateTransformationUrl,
  processAITransformation,
  getAvailableOperations,
  testSignature,
  listUploadedImages,
};
