const adminUserService = require("../services/adminUserService");
const { handleControllerError } = require("../services/serviceError");

const getAllUsers = async (req, res) => {
  try {
    const users = await adminUserService.listCustomers();
    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch customers",
      "Get Users Error"
    );
  }
};

const getUserCount = async (req, res) => {
  try {
    const count = await adminUserService.getCustomerCount();
    return res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch customer count",
      "Get User Count Error"
    );
  }
};

const updateUser = async (req, res) => {
  try {
    const user = await adminUserService.updateCustomer(
      req.params.id,
      req.body || {}
    );
    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update customer",
      "Update User Error"
    );
  }
};

const deleteUser = async (req, res) => {
  try {
    await adminUserService.deleteCustomer(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to delete customer",
      "Delete User Error"
    );
  }
};

module.exports = {
  getAllUsers,
  getUserCount,
  updateUser,
  deleteUser,
};
