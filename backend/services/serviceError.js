import logger from "../config/logger.js";

/**
 * Domain error carrying an HTTP status code and optional metadata from the service layer to controllers.
 */
class ServiceError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Maps service/domain errors or unexpected failures to uniform JSON HTTP responses.
 */
const handleControllerError = (res, error, fallbackMessage, logLabel) => {
  const extraFields =
    error && error.details && typeof error.details === "object"
      ? error.details
      : {};

  if (error && Number.isInteger(error.statusCode) && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message || fallbackMessage,
      ...extraFields,
    });
  }

  if (logLabel) {
    logger.error({ err: error, label: logLabel }, fallbackMessage);
  }

  const statusCode =
    error && Number.isInteger(error.statusCode) && error.statusCode >= 500
      ? error.statusCode
      : 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && error?.statusCode
        ? error.message || fallbackMessage
        : fallbackMessage,
    ...extraFields,
  });
};

export { ServiceError, handleControllerError };
export default { ServiceError, handleControllerError };
