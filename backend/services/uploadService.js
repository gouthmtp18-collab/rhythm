const cloudinary = require("../config/claudinary");

/**
 * Uploads an in-memory image buffer to a Cloudinary folder and returns its secure HTTPS URL.
 */
const uploadImageBuffer = (buffer, folder = "rhythm/uploads") =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

module.exports = {
  uploadImageBuffer,
};
