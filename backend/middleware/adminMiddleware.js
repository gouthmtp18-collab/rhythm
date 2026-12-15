
import logger from "../config/logger.js";

const adminMiddleware = (req, res, next) => {
  try {
    // Check whether the user is authenticated
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login.",
      });
    }

    // Check whether the user has admin privileges
    if (
      !req.user.role ||
      req.user.role.toLowerCase() !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    // Allow admin to continue
    next();

  } catch (error) {
    logger.error({ err: error }, "Admin middleware error");

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export default adminMiddleware;
