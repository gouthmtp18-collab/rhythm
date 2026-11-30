
const bcrypt = require("bcrypt");

const User = require("../models/User");
const Otp = require("../models/Otp");
const transporter = require("../config/email");

const {
    generateOtp,
    hashOtp,
    verifyOtp
} = require("../config/otp");

// =====================================
// SEND OTP
// =====================================

const sendOtp = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        // Validate required fields
        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "Fill all fields"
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
                message: "Email is already registered"
            });
        }

        // =====================================
        // PASSWORD VALIDATION
        // =====================================

        // Check minimum length
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters"
            });
        }

        // Check uppercase letter
        const uppercaseLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

        const hasUppercase = [...password].some(char =>
            uppercaseLetters.includes(char)
        );

        if (!hasUppercase) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least one uppercase letter"
            });
        }

        // Check special character
        const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';

        const hasSpecialCharacter = [...password].some(char =>
            specialCharacters.includes(char)
        );

        if (!hasSpecialCharacter) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least one special character"
            });
        }

        // =====================================
        // GENERATE OTP
        // =====================================

        const otp = generateOtp();

        // Hash OTP
        const hashedOTP = hashOtp(otp);

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // OTP expiration: 5 minutes
        const expiresAt = new Date(
            Date.now() + 5 * 60 * 1000
        );

        // =====================================
        // SAVE TEMPORARY SIGNUP INFORMATION
        // =====================================

        await Otp.findOneAndUpdate(
            {
                email: normalizedEmail
            },
            {
                name: name.trim(),
                email: normalizedEmail,
                phone: phone.trim(),
                password: hashedPassword,
                otp: hashedOTP,
                expiresAt: expiresAt,
                attempts: 0
            },
            {
                upsert: true,
                returnDocument: "after",
                runValidators: true
            }
        );

        // =====================================
        // SEND OTP EMAIL
        // =====================================

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: normalizedEmail,
            subject: "OTP Verification",

            html: `
                <h2>OTP Verification</h2>

                <p>Your OTP is:</p>

                <h1>${otp}</h1>

                <p>This OTP expires in 5 minutes.</p>
            `
        });

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully"
        });

    } catch (error) {
        console.error("Send OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send OTP"
        });
    }
};


// =====================================
// VERIFY OTP
// =====================================

const verifyOtpController = async (req, res) => {
    try {
        const { email, otp } = req.body;

        // Check required fields
        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        // Validate 6-digit OTP
        if (!/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 6-digit OTP"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find OTP record
        const otpRecord = await Otp.findOne({
            email: normalizedEmail
        });

        if (!otpRecord) {
            return res.status(404).json({
                success: false,
                message: "OTP not found. Please request a new OTP."
            });
        }

        // Check OTP expiration
        if (otpRecord.expiresAt.getTime() <= Date.now()) {
            await Otp.deleteOne({
                _id: otpRecord._id
            });

            return res.status(400).json({
                success: false,
                message: "OTP has expired. Please request a new OTP."
            });
        }

        // Limit incorrect attempts
        if (otpRecord.attempts >= 5) {
            await Otp.deleteOne({
                _id: otpRecord._id
            });

            return res.status(429).json({
                success: false,
                message: "Too many incorrect attempts. Request a new OTP."
            });
        }

        // Compare entered OTP with hashed OTP
        const isValid = verifyOtp(
            String(otp),
            otpRecord.otp
        );

        if (!isValid) {
            otpRecord.attempts += 1;

            await otpRecord.save();

            return res.status(400).json({
                success: false,
                message: "Incorrect OTP"
            });
        }

        // Check duplicate user again
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            await Otp.deleteOne({
                _id: otpRecord._id
            });

            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        // Create verified user
        const newUser = new User({
            name: otpRecord.name,
            email: otpRecord.email,
            phone: otpRecord.phone,
            password: otpRecord.password,
            isVerified: true
        });

        await newUser.save();

        // Delete OTP after successful verification
        await Otp.deleteOne({
            _id: otpRecord._id
        });

        return res.status(201).json({
            success: true,
            message: "Email verified and account created successfully"
        });

    } catch (error) {
        console.error("Verify OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};


// =====================================
// EXPORT CONTROLLER FUNCTIONS
// =====================================

module.exports = {
    sendOtp,
    verifyOtpController
};
