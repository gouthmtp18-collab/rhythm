import authService from "../services/authService.js";
import { handleControllerError } from "../services/serviceError.js";

const signup = async (req, res) => {
  try {
    await authService.initiateSignup(req.body || {});
    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to send OTP", "Signup Error");
  }
};

const login = async (req, res) => {
  try {
    const { token, user } = await authService.loginCustomer(req.body || {});
    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Server error during login",
      "Login Error"
    );
  }
};

const forgotPassword = async (req, res) => {
  try {
    const result = await authService.requestPasswordReset(req.body || {});
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Server error during forgot password",
      "Forgot Password Error"
    );
  }
};

const resetPassword = async (req, res) => {
  try {
    await authService.resetPassword(req.body || {});
    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Server error during password reset",
      "Reset Password Error"
    );
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await authService.getUserProfile(req.user.id);
    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load profile",
      "Get Profile Error"
    );
  }
};

const updateProfile = async (req, res) => {
  try {
    const user = await authService.updateUserProfile(req.user.id, req.body || {});
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Server error while updating profile",
      "Update Profile Error"
    );
  }
};

const uploadProfilePhoto = async (req, res) => {
  try {
    const { imageUrl, user } = await authService.uploadProfilePhoto(
      req.user.id,
      req.file
    );
    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully",
      imageUrl,
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to upload profile photo",
      "Upload Profile Photo Error"
    );
  }
};

const getGoogleAuthConfig = async (req, res) => {
  const config = authService.getGoogleAuthConfig();
  return res.status(200).json({
    success: true,
    ...config,
  });
};

const googleAuth = async (req, res) => {
  try {
    const { token, user } = await authService.authenticateWithGoogle(
      req.body || {}
    );
    return res.status(200).json({
      success: true,
      message: "Signed in with Google successfully",
      token,
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to complete Google authentication",
      "Google Auth Error"
    );
  }
};

export {
  signup,
  login,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  getGoogleAuthConfig,
  googleAuth,
};
