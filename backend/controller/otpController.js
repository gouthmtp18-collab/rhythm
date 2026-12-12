const otpService = require("../services/otpService");
const { handleControllerError } = require("../services/serviceError");

const sendOtp = async (req, res) => {
  try {
    await otpService.sendOtp(req.body || {});
    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to send OTP", "Send OTP Error");
  }
};

const verifyOtpController = async (req, res) => {
  try {
    const { token, user } = await otpService.verifyOtpAndCreateUser(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Email verified and account created successfully",
      token,
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "OTP verification failed",
      "Verify OTP Error"
    );
  }
};

module.exports = {
  sendOtp,
  verifyOtpController,
};
