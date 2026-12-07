
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Otp = require("../models/Otp");
const Order = require("../models/Order");
const transporter = require("../config/email");

const {
    generateOtp,
    hashOtp,
    verifyOtp
} = require("../config/otp");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validatePassword = (password) => {
    if (typeof password !== "string" || password.length < 6) {
        return "Password must contain at least 6 characters";
    }

    const uppercaseLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const hasUppercase = [...password].some(char =>
        uppercaseLetters.includes(char)
    );
    if (!hasUppercase) {
        return "Password must contain at least one uppercase letter";
    }

    const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
    const hasSpecialCharacter = [...password].some(char =>
        specialCharacters.includes(char)
    );
    if (!hasSpecialCharacter) {
        return "Password must contain at least one special character";
    }

    return null;
};

// SEND / RESEND OTP

const sendOtp = async (req, res) => {
    let createdOrUpdatedOtpEmail = null;
    let isResendOnly = false;

    try {
        const { name, email, phone, password } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid Email Address"
            });
        }

        // Check existing user (clean up orphaned unverified account from failed pre-fix signups if no orders exist)
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            const hasOrders = await Order.exists({ user: existingUser._id });
            if (
                existingUser.isVerified === false &&
                existingUser.role === "user" &&
                !hasOrders
            ) {
                await User.deleteOne({ _id: existingUser._id });
            } else {
                return res.status(409).json({
                    success: false,
                    message: "Email is already registered"
                });
            }
        }

        isResendOnly =
            name === undefined &&
            phone === undefined &&
            password === undefined;

        const otp = generateOtp();
        const hashedOTP = hashOtp(otp);
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        if (isResendOnly) {
            const existingOtp = await Otp.findOne({ email: normalizedEmail });

            if (!existingOtp) {
                return res.status(404).json({
                    success: false,
                    message: "Signup session expired. Please sign up again."
                });
            }

            existingOtp.otp = hashedOTP;
            existingOtp.expiresAt = expiresAt;
            existingOtp.attempts = 0;
            await existingOtp.save();
        } else {
            // Validate required fields for initial signup
            if (
                typeof name !== "string" ||
                typeof phone !== "string" ||
                typeof password !== "string" ||
                !name.trim() ||
                !phone.trim() ||
                !password
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill all fields"
                });
            }

            const nameRegex = /^[A-Za-z\s]+$/;
            if (!nameRegex.test(name.trim())) {
                return res.status(400).json({
                    success: false,
                    message: "Pls enter valid Name"
                });
            }

            const trimmedPhone = phone.trim();
            const phoneRegex = /^[6-9]\d{9}$/;
            if (!phoneRegex.test(trimmedPhone)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter valid phone Number"
                });
            }

            const existingNumber = await User.findOne({ phone: trimmedPhone });
            if (existingNumber) {
                const hasOrders = await Order.exists({ user: existingNumber._id });
                if (
                    existingNumber.isVerified === false &&
                    existingNumber.role === "user" &&
                    !hasOrders
                ) {
                    await User.deleteOne({ _id: existingNumber._id });
                } else {
                    return res.status(400).json({
                        success: false,
                        message: "Number is already registered"
                    });
                }
            }

            const passwordError = validatePassword(password);
            if (passwordError) {
                return res.status(400).json({
                    success: false,
                    message: passwordError
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            await Otp.findOneAndUpdate(
                {
                    email: normalizedEmail
                },
                {
                    name: name.trim(),
                    email: normalizedEmail,
                    phone: trimmedPhone,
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
            createdOrUpdatedOtpEmail = normalizedEmail;
        }

        // SEND OTP EMAIL

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.SMTP_USER,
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
        if (createdOrUpdatedOtpEmail && !isResendOnly) {
            await Otp.deleteOne({ email: createdOrUpdatedOtpEmail }).catch(() => {});
        }
        console.error("Send OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send OTP"
        });
    }
};


// VERIFY OTP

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

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from backend environment");
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error"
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

        const token = jwt.sign(
            {
                id: newUser._id,
                email: newUser.email,
                role: newUser.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(201).json({
            success: true,
            message: "Email verified and account created successfully",
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                phone: newUser.phone,
                role: newUser.role,
                profileImage: newUser.profileImage || ""
            }
        });

    } catch (error) {
        console.error("Verify OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};


// EXPORT CONTROLLER FUNCTIONS

module.exports = {
    sendOtp,
    verifyOtpController
};
