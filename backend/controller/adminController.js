const adminService = require("../services/adminService");
const { handleControllerError } = require("../services/serviceError");

const getTotalProducts = async (req, res) => {
  try {
    const totalProducts = await adminService.getTotalProducts();
    return res.status(200).json({
      success: true,
      totalProducts,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to get total products",
      "Error counting products"
    );
  }
};

const adminLogin = async (req, res) => {
  try {
    const { token, admin } = await adminService.loginAdmin(req.body || {});
    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      token,
      admin,
    });
  } catch (error) {
    return handleControllerError(res, error, "Server error", "Admin login error");
  }
};

module.exports = {
  adminLogin,
  getTotalProducts,
};
