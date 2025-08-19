const ImageKit = require("imagekit");
const axios = require("axios");
const {
  IMAGEKIT_PUBLIC_KEY,
  IMAGEKIT_PRIVATE_KEY,
  IMAGEKIT_URL_ENDPOINT,
} = require("../config/envVars");

// Initialize ImageKit SDK
const imagekit = new ImageKit({
  publicKey: IMAGEKIT_PUBLIC_KEY,
  privateKey: IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: IMAGEKIT_URL_ENDPOINT,
});

/**
 * Get authentication parameters for ImageKit upload
 * @returns {Object} - Authentication parameters
 */
function getAuthParams() {
  // The SDK handles signature/token/expire
  return imagekit.getAuthenticationParameters();
}

/**
 * Upload file to ImageKit
 * @param {Object} file - Multer file object
 * @returns {Promise<Object>} - Upload result
 */
async function uploadFile(file) {
  try {
    const result = await imagekit.upload({
      file: file.buffer,
      fileName: file.originalname,
      folder: "/wedding-editor/",
      useUniqueFileName: true,
    });

    return result;
  } catch (error) {
    console.error("Error uploading file to ImageKit:", error);
    throw error;
  }
}

/**
 * Upload image from URL to ImageKit
 * @param {string} imageUrl - URL of the image to upload
 * @returns {Promise<string>} - ImageKit URL
 */
async function uploadImageFromUrl(imageUrl) {
  // If already an ImageKit URL, return as is
  if (isImageKitUrl(imageUrl)) return imageUrl;
  // Download the image
  const response = await axios.get(imageUrl, { responseType: "arraybuffer" });
  const fileBuffer = Buffer.from(response.data);
  const fileName = `uploaded_${Date.now()}.jpg`;
  // Upload to ImageKit
  const result = await imagekit.upload({
    file: fileBuffer,
    fileName,
    folder: "/wedding-editor/",
    useUniqueFileName: true,
  });
  return result.url;
}

/**
 * Generate transformation URL for ImageKit images
 * @param {string} imageUrl - Original ImageKit URL
 * @param {string} transformation - Transformation parameters
 * @returns {string} - Transformed URL
 */
function generateTransformationUrl(imageUrl, transformation) {
  if (!isImageKitUrl(imageUrl)) throw new Error("URL is not from ImageKit");
  // Use SDK's url method for transformation
  return imagekit.url({
    src: imageUrl,
    transformation: [{ raw: transformation }],
  });
}

/**
 * Check if URL is from ImageKit
 * @param {string} url - URL to check
 * @returns {boolean} - True if URL is from ImageKit
 */
function isImageKitUrl(url) {
  return url.includes("ik.imagekit.io");
}

/**
 * Get transformation parameters for different AI operations
 * @param {string} operation - Operation type
 * @param {string} prompt - Optional prompt for AI operations
 * @returns {string} - Transformation parameters
 */
function getTransformationParams(operation, prompt = "") {
  switch (operation) {
    case "remove-bg-dotbg":
      return "e-removedotbg";
    case "remove-bg-bgremove":
      return "e-bgremove";
    case "drop-shadow":
      return "e-dropshadow";
    case "retouch":
      return "e-retouch";
    case "upscale":
      return "e-upscale";
    case "variation":
      return "e-genvar";
    case "face-crop":
      return "fo-face";
    case "smart-crop":
      return "fo-auto";
    case "change-bg":
      return prompt
        ? `e-changebg-prompt-${encodeURIComponent(prompt)}`
        : "e-changebg";
    case "edit-image":
      return prompt ? `e-edit-prompt-${encodeURIComponent(prompt)}` : "e-edit";
    case "generative-fill":
      return prompt
        ? `bg-genfill-prompt-${encodeURIComponent(prompt)}`
        : "bg-genfill";
    default:
      return "";
  }
}

/**
 * List uploaded images from ImageKit
 * @param {Object} options - List options
 * @param {number} options.limit - Number of images to fetch (default: 20)
 * @param {string} options.path - Folder path to list (default: "/wedding-editor/")
 * @param {string} options.searchQuery - Search query for filtering
 * @param {number} options.page - Page number (default: 1)
 * @returns {Promise<Array>} - Array of uploaded images
 */
async function listUploadedImages(options = {}) {
  try {
    const {
      limit = 20,
      path = "/wedding-editor/",
      searchQuery = "",
      page = 1,
    } = options;

    const skip = (page - 1) * limit;

    const listOptions = {
      path,
      limit,
      skip,
    };

    if (searchQuery) {
      listOptions.searchQuery = searchQuery;
    }

    const result = await imagekit.listFiles(listOptions);

    return result
      .map((file) => ({
        id: file.fileId,
        name: file.name,
        url: file.url,
        thumbnailUrl: file.thumbnailUrl,
        size: file.size,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
        type: file.type,
        path: file.filePath,
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ); // Sort by newest first
  } catch (error) {
    console.error("Error listing uploaded images:", error);
    throw error;
  }
}

module.exports = {
  getAuthParams,
  uploadFile,
  uploadImageFromUrl,
  generateTransformationUrl,
  isImageKitUrl,
  getTransformationParams,
  listUploadedImages,
  imagekit, // Exported for advanced use if needed
};
