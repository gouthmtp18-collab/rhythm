
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";

import { Music2, Mail, ArrowRight } from "lucide-react";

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
    <div className="min-h-screen w-full flex items-center justify-center px-3.5 sm:px-5 py-7 bg-[radial-gradient(circle_at_top_left,rgba(255,81,69,0.13),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,81,69,0.08),transparent_35%),#0d0d0f]">
      <div className="w-full max-w-[460px] rounded-[18px] bg-[#1c1c20] border border-[#303036] px-5 py-8 sm:px-9 sm:py-10 shadow-[0_15px_50px_rgba(0,0,0,0.4)] text-center">
        {/* Logo */}
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#ff5145]/12 border border-[#ff5145]/25 text-[#ff5145]">
          <Music2 size={32} />
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-2xl sm:text-[28px] font-bold tracking-tight text-white">
          Verify Your Email
        </h1>

        <p className="mb-3 text-sm leading-relaxed text-[#a5a5ad]">
          We have sent a verification code to
        </p>

        <p className="mb-7 flex items-center justify-center gap-2 break-all text-xs sm:text-sm font-semibold text-[#ff655b]">
          <Mail size={17} className="shrink-0" />
          {email}
        </p>

        {/* OTP Form */}
        <form onSubmit={handleVerify}>
          <label className="mb-4 block text-sm font-semibold text-[#e5e5e7]">
            Enter 6-Digit OTP
          </label>

          <div className="mb-6 flex justify-center gap-1.5 sm:gap-3">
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
                onChange={(e) => handleChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onPaste={index === 0 ? handlePaste : undefined}
                autoComplete="one-time-code"
                aria-label={`OTP digit ${index + 1}`}
                className="h-12 w-10 sm:h-[58px] sm:w-[52px] rounded-[10px] border border-[#414149] bg-[#27272d] text-center text-xl sm:text-[23px] font-bold text-white outline-none transition hover:border-[#ff5145] focus:border-[#ff5145] focus:bg-[#30272a] focus:ring-3 focus:ring-[#ff5145]/15"
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <p className="mb-4 rounded-lg border border-[#ff5145]/25 bg-[#ff5145]/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#ff7770]">
              {error}
            </p>
          )}

          {/* Success Message */}
          {success && (
            <p className="mb-4 rounded-lg border border-green-400/20 bg-green-400/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-green-400">
              {success}
            </p>
          )}

          {/* Verify Button */}
          <button
            type="submit"
            disabled={loading || otp.join("").length !== 6}
            className="mt-1 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-[9px] bg-[#ff5145] text-[15px] font-bold text-white transition hover:not-disabled:bg-[#e94338] hover:not-disabled:-translate-y-0.5 hover:not-disabled:shadow-[0_7px_20px_rgba(255,81,69,0.2)] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Verifying..." : "Verify OTP"}
            {!loading && <ArrowRight size={19} />}
          </button>
        </form>

        {/* Resend OTP */}
        <div className="mt-7 text-center">
          <p className="mb-2 text-[13px] text-[#a5a5ad]">
            Didn't receive the OTP?
          </p>

          {timer > 0 ? (
            <p className="text-[13px] font-semibold text-[#ff655b]">
              Resend OTP in {timer}s
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading}
              className="px-2.5 py-1 text-sm font-bold text-[#ff655b] transition hover:not-disabled:text-[#ff887f] hover:not-disabled:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {resendLoading ? "Sending..." : "Resend OTP"}
            </button>
          )}
        </div>

        {/* Login Navigation */}
        <p className="mt-7 flex items-center justify-center gap-1.5 text-[13px] text-[#a5a5ad]">
          Already verified?
          <Link
            to="/login"
            className="font-bold text-[#ff655b] transition hover:text-[#ff887f] hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );

}

export default OTP;
