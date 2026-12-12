/**
 * Domain error carrying an HTTP status code from the service layer to controllers.
 */
class ServiceError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

/**
 * Maps service/domain errors or unexpected failures to uniform JSON HTTP responses.
 */
const handleControllerError = (res, error, fallbackMessage, logLabel) => {
  if (error && Number.isInteger(error.statusCode) && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message || fallbackMessage,
    });
  }

  if (logLabel) {
    console.error(`${logLabel}:`, error);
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
  });
};

module.exports = {
  ServiceError,
  handleControllerError,
};
