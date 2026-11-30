
const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        unique: true
    },

    phone: {
        type: String,
        required: true
    },

    password: {
        type: String,
        required: true
    },

    otp: {
        type: String,
        required: true
    },

    expiresAt: {
        type: Date,
        required: true
    },

    attempts: {
        type: Number,
        default: 0
    },
    isVerified: {
    type: Boolean,
    default: false
}
}, {
    timestamps: true
});

module.exports = mongoose.model("Otp", otpSchema);
