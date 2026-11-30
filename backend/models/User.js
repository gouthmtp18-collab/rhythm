
const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
    },

    // User profile photo URL
    profileImage: {
      type: String,
      default: "",
    },

    password: {
      type: String,
      required: true,
    },

    // User role: user or admin
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    profileImage: {
  type: String,
  default: ""
},

    resetPasswordToken: {
      type: String,
      default: null,
    },

    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", UserSchema);

module.exports = User;
