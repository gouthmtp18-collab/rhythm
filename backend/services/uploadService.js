import crypto from "crypto";
import path from "path";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { createS3Client, getS3Config } from "../config/s3.js";
import { ServiceError } from "./serviceError.js";

const MIME_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

const resolveExtension = (mimetype = "", originalname = "") => {
  const cleanMime = String(mimetype).toLowerCase().trim();
  if (MIME_EXTENSIONS[cleanMime]) return MIME_EXTENSIONS[cleanMime];

  const ext = path.extname(String(originalname || "")).toLowerCase();
  return /^\.[a-z0-9]{1,5}$/.test(ext) ? ext : ".jpg";
};

const resolveContentType = (mimetype = "", ext = ".jpg") => {
  if (typeof mimetype === "string" && mimetype.startsWith("image/")) {
    return mimetype;
  }
  const byExt = Object.entries(MIME_EXTENSIONS).find(([, val]) => val === ext);
  return byExt ? byExt[0] : "image/jpeg";
};

/**
 * Constructs the public HTTPS URL for a stored S3 object.
 */
const buildS3PublicUrl = ({ bucket, region, key, publicBaseUrl = "" }) => {
  if (publicBaseUrl) {
    return `${publicBaseUrl}/${key}`;
  }
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
};

/**
 * Validates whether a URL points to an HTTPS S3 object (matching the configured bucket when set).
 */
const isValidS3ImageUrl = (rawUrl) => {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;

  const { bucket, publicBaseUrl } = getS3Config();
  if (publicBaseUrl) {
    try {
      const base = new URL(publicBaseUrl);
      if (parsed.hostname === base.hostname) return true;
    } catch {
      // Ignore malformed optional override
    }
  }

  const host = parsed.hostname.toLowerCase();
  if (!host.endsWith(".amazonaws.com")) return false;
  if (bucket && !host.startsWith(`${bucket.toLowerCase()}.s3`) && !parsed.pathname.startsWith(`/${bucket}/`)) {
    return false;
  }

  return true;
};

/**
 * Uploads an in-memory image buffer to an AWS S3 bucket and returns its public HTTPS URL.
 */
const uploadImageBuffer = async (
  buffer,
  folder = "rhythm/uploads",
  options = {}
) => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new ServiceError(400, "Valid image file buffer is required");
  }

  const config = getS3Config();
  if (!config.isConfigured) {
    throw new ServiceError(
      503,
      "AWS S3 storage is not configured on the server. Please set AWS_S3_BUCKET, AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in backend/.env."
    );
  }

  const cleanFolder = String(folder || "rhythm/uploads")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  const ext = resolveExtension(options.mimetype, options.originalname);
  const contentType = resolveContentType(options.mimetype, ext);
  const key = `${cleanFolder}/${Date.now()}-${crypto.randomUUID()}${ext}`;

  const putParams = {
    Bucket: config.bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  };

  if (config.acl) {
    putParams.ACL = config.acl;
  }

  const s3Client = options.client || createS3Client();
  await s3Client.send(new PutObjectCommand(putParams));

  return buildS3PublicUrl({
    bucket: config.bucket,
    region: config.region,
    key,
    publicBaseUrl: config.publicBaseUrl,
  });
};

/**
 * Best-effort deletion of a previously uploaded S3 object given its URL.
 */
const deleteS3ObjectByUrl = async (fileUrl, clientOverride = null) => {
  const config = getS3Config();
  if (!config.isConfigured || !fileUrl) return false;

  try {
    const parsed = new URL(fileUrl);
    if (!isValidS3ImageUrl(fileUrl)) return false;

    let key = parsed.pathname.replace(/^\/+/, "");
    if (key.startsWith(`${config.bucket}/`)) {
      key = key.slice(config.bucket.length + 1);
    }
    if (!key) return false;

    const s3Client = clientOverride || createS3Client();
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: decodeURIComponent(key),
      })
    );
    return true;
  } catch {
    return false;
  }
};

export {
  uploadImageBuffer,
  deleteS3ObjectByUrl,
  buildS3PublicUrl,
  isValidS3ImageUrl,
};
export default {
  uploadImageBuffer,
  deleteS3ObjectByUrl,
  buildS3PublicUrl,
  isValidS3ImageUrl,
};
