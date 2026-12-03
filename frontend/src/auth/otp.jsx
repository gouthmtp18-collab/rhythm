
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";

import { Music2, Mail, ArrowRight } from "lucide-react";

import "../style/otp.css";

function OTP() {

  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email;

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);

  const inputRefs = useRef([]);

  // Redirect if email is missing
  useEffect(() => {
    if (!email) {
      navigate("/signup", { replace: true });
    }
  }, [email, navigate]);

  // Resend OTP countdown
  useEffect(() => {

    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);

  }, [timer]);

  // Handle OTP input
  const handleChange = (value, index) => {

    if (!/^\d*$/.test(value)) return;

    const updatedOTP = [...otp];
    updatedOTP[index] = value.slice(-1);

    setOtp(updatedOTP);
    setError("");
    setSuccess("");

    // Move to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

  };

  // Handle backspace
  const handleKeyDown = (e, index) => {

    if (
      e.key === "Backspace" &&
      !otp[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

  };

  // Handle paste
  const handlePaste = (e) => {

    e.preventDefault();

    const pastedOTP = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedOTP) return;

    const updatedOTP = ["", "", "", "", "", ""];

    pastedOTP.split("").forEach((digit, index) => {
      updatedOTP[index] = digit;
    });

    setOtp(updatedOTP);

    const nextIndex = Math.min(pastedOTP.length, 5);
    inputRefs.current[nextIndex]?.focus();

  };

  // Verify OTP
  const handleVerify = async (e) => {

    e.preventDefault();

    setError("");
    setSuccess("");

    const enteredOTP = otp.join("");

    if (enteredOTP.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    try {

      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/verify-otp",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email,
            otp: enteredOTP
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (data.token) {
        localStorage.setItem("rhythm-token", data.token);
      }

      if (data.user) {
        localStorage.setItem("rhythm-user", JSON.stringify(data.user));
      }

      setSuccess(data.message || "Email verified successfully!");

      // Navigate to Home if logged in, otherwise Login
      navigate(data.token ? "/home" : "/login", { replace: true });

    } catch (error) {

      console.error("OTP Verification Error:", error);

      setError(error.message || "Unable to verify OTP.");

    } finally {

      setLoading(false);

    }

  };

  // Resend OTP
  const handleResend = async () => {

    setError("");
    setSuccess("");

    try {

      setResendLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/send-otp",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp(["", "", "", "", "", ""]);
      setTimer(60);

      setSuccess(data.message || "A new OTP has been sent.");

      inputRefs.current[0]?.focus();

    } catch (error) {

      console.error("Resend OTP Error:", error);

      setError(error.message || "Unable to resend OTP.");

    } finally {

      setResendLoading(false);

    }

  };

  if (!email) return null;

  return (

    <div className="auth-container">

      <div className="auth-card otp-card">

        {/* Logo */}

        <div className="auth-logo">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1>Verify Your Email</h1>

        <p className="auth-subtitle">
          We have sent a verification code to
        </p>

        <p className="otp-email">
          <Mail size={17} />
          {email}
        </p>

        {/* OTP Form */}

        <form onSubmit={handleVerify}>

          <label className="otp-label">
            Enter 6-Digit OTP
          </label>

          <div className="otp-input-container">

            {otp.map((digit, index) => (

              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                maxLength="1"
                value={digit}
                onChange={(e) =>
                  handleChange(e.target.value, index)
                }
                onKeyDown={(e) =>
                  handleKeyDown(e, index)
                }
                onPaste={index === 0 ? handlePaste : undefined}
                autoComplete="one-time-code"
                aria-label={`OTP digit ${index + 1}`}
              />

            ))}

          </div>

          {/* Error Message */}

          {error && (
            <p className="error-message">
              {error}
            </p>
          )}

          {/* Success Message */}

          {success && (
            <p className="success-message">
              {success}
            </p>
          )}

          {/* Verify Button */}

          <button
            type="submit"
            className="auth-button"
            disabled={loading || otp.join("").length !== 6}
          >

            {loading ? "Verifying..." : "Verify OTP"}

            {!loading && <ArrowRight size={19} />}

          </button>

        </form>

        {/* Resend OTP */}

        <div className="resend-section">

          <p>Didn't receive the OTP?</p>

          {timer > 0 ? (

            <p className="otp-timer">
              Resend OTP in {timer}s
            </p>

          ) : (

            <button
              type="button"
              className="resend-button"
              onClick={handleResend}
              disabled={resendLoading}
            >
              {resendLoading ? "Sending..." : "Resend OTP"}
            </button>

          )}

        </div>

        {/* Login Navigation */}

        <p className="auth-footer">

          Already verified?

          <Link to="/login">
            Login
          </Link>

        </p>

      </div>

    </div>

  );

}

export default OTP;
