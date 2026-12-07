
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const transporter = require("../config/email");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validatePassword = (password) => {
  if (typeof password !== "string" || password.length < 6) {
    return "Password must be at least 6 characters";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }

  const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
  if (![...password].some((char) => specialCharacters.includes(char))) {
    return "Password must contain at least one special character";
  }

  return null;
};

// SIGNUP API

const signup = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validate required fields
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields"
      });
    }
       // Validate number
         const ValidateNumber = phone.trim();
       const existingNumber = await User.findOne({
        phone : ValidateNumber
       })

       if(existingNumber){
        return res.status(400).json({
          success : false,
          message : "Number is already registered"
        })
       };

    // Validate name format
    const nameRegex = /^[A-Za-z\s]+$/;;
    if (!nameRegex.test(name.trim())) {
      return res.status(400).json({
        success: false,
        message: "Pls enter valid Name"
      });
    }

    // Validate the Phone

    const phoneRegex = /^[6-9]\d{9}$/;

    if (!phoneRegex.test(phone.trim())){
          return res.status(400).json({
            success : false,
            message : "Enter valid phone Number" 
          })
    }

    // Validate email
    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Email Address"
      });
    }

    // Validate password
    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashedPassword
    });

    await newUser.save();

    return res.status(201).json({
      success: true,
      message: "Account created successfully"
    });

  } catch (error) {
    console.log("Signup Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error during signup"
    });
  }
};


// LOGIN API

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate fields
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter email and password"
      });
    }

    // Validate email
    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Email address"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Compare passwords
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from backend environment");
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    // Login successful
    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || ""
      }
    });

  } catch (error) {
    console.log("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login"
    });
  }
};



// FORGOT PASSWORD API

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email
    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await User.findOne({
      email: normalizedEmail
    });

    // Do not reveal whether account exists
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If the account exists, a reset link will be sent."
      });
    }

    // Generate secure token
    const resetToken = crypto
      .randomBytes(32)
      .toString("hex");

    // Hash token
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.resetPasswordToken = hashedToken;

    // Token expires after 15 minutes
    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    // Generate reset link
    const resetLink =
      `${process.env.FRONTEND_URL}/resetpassword?token=${resetToken}&email=${encodeURIComponent(normalizedEmail)}`;

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: normalizedEmail,
        subject: "Password Reset Request",

        html: `
          <h2>Password Reset</h2>

          <p>You requested to reset your password.</p>

          <p>Click below to create a new password:</p>

          <a href="${resetLink}">
            Reset Password
          </a>

          <p>This link expires in 15 minutes.</p>

          <p>If you did not request this, ignore this email.</p>
        `
      });

    } catch (emailError) {
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;

      await user.save();

      console.log("Email Error:", emailError);

      return res.status(500).json({
        success: false,
        message: "Unable to send reset email"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reset email sent"
    });

  } catch (error) {
    console.log("Forgot Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during forgot password"
    });
  }
};


// RESET PASSWORD API

const resetPassword = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;

    // Validate fields
    if (
      typeof email !== "string" ||
      typeof token !== "string" ||
      typeof newPassword !== "string" ||
      !email.trim() ||
      !token ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    // Validate password
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    // Hash received token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find user with valid token
    const user = await User.findOne({
      email: email.trim().toLowerCase(),

      resetPasswordToken: hashedToken,

      resetPasswordExpires: {
        $gt: new Date()
      }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(
      newPassword,
      10
    );

    user.password = hashedPassword;

    // Clear reset token
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully"
    });

  } catch (error) {
    console.log("Reset Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during password reset"
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.log("Get Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load profile",
    });
  }
};

/* UPDATE USER PROFILE API */

const updateProfile = async (req, res) => {
  try {
    const { name, email, phone, profileImage } = req.body;

    // Find the logged-in user
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update name
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name is required",
        });
      }

      user.name = name.trim();
    }

    // Update email
    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Email is required",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address",
        });
      }

      // Check if another user already has this email
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already registered",
        });
      }

      user.email = normalizedEmail;
    }

    // Update phone number
    if (phone !== undefined) {
      if (typeof phone !== "string" || !phone.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number",
        });
      }

      user.phone = phone.trim();
    }

    // Update profile photo if provided
    if (profileImage !== undefined) {
      if (typeof profileImage !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid profile image URL",
        });
      }

      if (profileImage === "") {
        user.profileImage = "";
      } else {
        let imageUrl;

        try {
          imageUrl = new URL(profileImage);
        } catch {
          return res.status(400).json({
            success: false,
            message: "Invalid image URL",
          });
        }

        if (
          imageUrl.protocol !== "https:" ||
          imageUrl.hostname !== "res.cloudinary.com"
        ) {
          return res.status(400).json({
            success: false,
            message: "Please upload a valid Cloudinary image",
          });
        }

        user.profileImage = imageUrl.href;
      }
    }

    // Save all changes to MongoDB
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.log("Update Profile Error:", error);

    // Duplicate email error
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while updating profile",
    });
  }
};


// EXPORT CONTROLLERS


module.exports = {
  signup,
  login,
  forgotPassword,
  resetPassword,
  updateProfile,
  getProfile,
};
