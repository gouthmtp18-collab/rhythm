
const crypto = require("crypto");

// Generate a random 6-digit OTP
const generateOtp = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Hash OTP using SHA-256
const hashOtp = (otp) => {
    return crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex");
};

// Compare entered OTP with stored hash
const verifyOtp = (enteredOtp, hashedOtp) => {
    const enteredHash = hashOtp(enteredOtp);

    const enteredBuffer = Buffer.from(enteredHash, "hex");
    const storedBuffer = Buffer.from(hashedOtp, "hex");

    return crypto.timingSafeEqual(
        enteredBuffer,
        storedBuffer
    );
};

module.exports = {
    generateOtp,
    hashOtp,
    verifyOtp
};
