import { S3Client } from "@aws-sdk/client-s3";

/**
 * Reads AWS S3 configuration from environment variables.
 */
const getS3Config = () => {
  const bucket = (process.env.AWS_S3_BUCKET || "").trim();
  const region = (process.env.AWS_REGION || "").trim();
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || "").trim();
  const publicBaseUrl = (process.env.AWS_S3_PUBLIC_BASE_URL || "")
    .trim()
    .replace(/\/+$/, "");

  return {
    bucket,
    region,
    accessKeyId,
    secretAccessKey,
    publicBaseUrl,
    acl: (process.env.AWS_S3_ACL || "").trim(),
    isConfigured: Boolean(bucket && region && accessKeyId && secretAccessKey),
  };
};

/**
 * Builds an AWS SDK v3 S3Client using configured credentials and region.
 */
const createS3Client = () => {
  const { region, accessKeyId, secretAccessKey } = getS3Config();
  return new S3Client({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
};

export { getS3Config, createS3Client };
export default { getS3Config, createS3Client };
