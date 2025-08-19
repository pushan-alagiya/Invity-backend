const {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const {
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  AWS_REGION,
  AWS_BUCKET,
} = require('../config/envVars');

const aws_config = {
  accessKeyId: AWS_ACCESS_KEY_ID,
  secretAccessKey: AWS_SECRET_ACCESS_KEY,
  region: AWS_REGION,
  bucket: AWS_BUCKET,
};

const s3 = new S3Client(aws_config);

async function getObjectURL(key, config = {}) {
  try {
    const command = new GetObjectCommand({
      Bucket: AWS_BUCKET,
      Key: key,
      ...config,
    });

    // Generate the signed URL
    const url = await getSignedUrl(s3, command);
    return url;
  } catch (error) {
    console.error('Error getting object URL:', error);
    throw error;
  }
}

async function putObject(key, contentType) {
  try {
    const command = new PutObjectCommand({
      Bucket: AWS_BUCKET,
      Key: key,
      ContentType: contentType,
    });

    // Generate the signed URL
    const url = await getSignedUrl(s3, command);
    return url;
  } catch (error) {
    console.error('Error putting object:', error);
    throw error;
  }
}
module.exports = { getObjectURL, putObject, s3 };
