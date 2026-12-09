
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

import { Music2, Mail, ArrowRight } from "lucide-react";

function OTP() {

  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const email =
    location.state?.email ||
    sessionStorage.getItem("rhythm-otp-email") ||
    "";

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

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (data.token) {
        localStorage.setItem("rhythm-token", data.token);
      }

      if (data.user) {
        localStorage.setItem("rhythm-user", JSON.stringify(data.user));
      }

      sessionStorage.removeItem("rhythm-otp-email");

      setSuccess(data.message || "Email verified successfully!");
      showToast({
        type: "success",
        title: "Email Verified",
        message: data.message || "Account created successfully!",
      });

      // Navigate to Home if logged in, otherwise Login
      navigate(data.token ? "/home" : "/login", { replace: true });

    } catch (error) {

      console.error("OTP Verification Error:", error);

      setError(error.message || "Unable to verify OTP.");
      showToast({
        type: "error",
        title: "Verification Failed",
        message: error.message || "Unable to verify OTP.",
      });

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

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp(["", "", "", "", "", ""]);
      setTimer(60);

      setSuccess(data.message || "A new OTP has been sent.");
      showToast({
        type: "info",
        title: "OTP Resent",
        message: data.message || "A new verification code has been sent.",
      });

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

    <div className="min-h-screen w-full flex justify-center items-center py-[30px] px-[20px] max-[480px]:py-[20px] max-[480px]:px-[14px] bg-[radial-gradient(circle_at_top_left,rgba(255,81,69,0.13),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,81,69,0.08),transparent_35%),#0d0d0f] font-[Arial,Helvetica,sans-serif] box-border">

      <div className="w-full max-w-[460px] py-[40px] px-[35px] max-[480px]:py-[32px] max-[480px]:px-[20px] bg-[#1c1c20] border border-[#303036] rounded-[18px] shadow-[0_15px_50px_rgba(0,0,0,0.4)] text-center">

        {/* Logo */}

        <div className="w-[65px] h-[65px] mx-auto mb-[22px] flex items-center justify-center text-[#ff5145] bg-[rgba(255,81,69,0.12)] border border-[rgba(255,81,69,0.25)] rounded-[18px]">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1 className="m-0 mb-[12px] text-[#ffffff] text-[28px] max-[480px]:text-[24px] font-bold tracking-[-0.5px]">
          Verify Your Email
        </h1>

        <p className="m-0 mb-[12px] text-[#a5a5ad] text-[14px] leading-[1.6]">
          We have sent a verification code to
        </p>

        <p className="flex items-center justify-center gap-[9px] m-0 mb-[30px] text-[#ff655b] text-[14px] max-[480px]:text-[12px] font-semibold break-all">
          <Mail size={17} className="shrink-0" />
          {email}
        </p>

        {/* OTP Form */}

        <form onSubmit={handleVerify}>

          <label className="block mb-[16px] text-[#e5e5e7] text-[14px] font-semibold">
            Enter 6-Digit OTP
          </label>

          <div className="flex justify-center gap-[12px] max-[480px]:gap-[8px] max-[350px]:gap-[6px] mb-[25px]">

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
                className="w-[52px] h-[58px] max-[480px]:w-[43px] max-[480px]:h-[52px] max-[350px]:w-[38px] max-[350px]:h-[48px] bg-[#27272d] border border-[#414149] rounded-[10px] outline-none text-[#ffffff] text-[23px] max-[480px]:text-[20px] font-bold text-center transition-all duration-200 ease-in-out hover:border-[#ff5145] focus:border-[#ff5145] focus:bg-[#30272a] focus:shadow-[0_0_0_3px_rgba(255,81,69,0.13)]"
              />

            ))}

          </div>

          {/* Error Message */}

          {error && (
            <p className="m-0 mb-[18px] py-[11px] px-[13px] text-[#ff7770] bg-[rgba(255,81,69,0.10)] border border-[rgba(255,81,69,0.25)] rounded-[8px] text-[13px] leading-[1.5]">
              {error}
            </p>
          )}

          {/* Success Message */}

          {success && (
            <p className="m-0 mb-[18px] py-[11px] px-[13px] text-[#4ade80] bg-[rgba(74,222,128,0.09)] border border-[rgba(74,222,128,0.22)] rounded-[8px] text-[13px] leading-[1.5]">
              {success}
            </p>
          )}

          {/* Verify Button */}

          <button
            type="submit"
            className="w-full min-h-[50px] flex items-center justify-center gap-[10px] mt-[5px] bg-[#ff5145] border-none rounded-[9px] text-[#ffffff] text-[15px] font-bold cursor-pointer transition-all duration-250 ease-in-out hover:not-disabled:bg-[#e94338] hover:not-disabled:-translate-y-[2px] hover:not-disabled:shadow-[0_7px_20px_rgba(255,81,69,0.2)] disabled:opacity-55 disabled:cursor-not-allowed"
            disabled={loading || otp.join("").length !== 6}
          >

            {loading ? "Verifying..." : "Verify OTP"}

            {!loading && <ArrowRight size={19} />}

          </button>

        </form>

        {/* Resend OTP */}

        <div className="mt-[28px] text-center">

          <p className="m-0 mb-[9px] text-[#a5a5ad] text-[13px]">
            Didn't receive the OTP?
          </p>

          {timer > 0 ? (

            <p className="m-0 mb-[9px] text-[13px] text-[#ff655b] font-semibold">
              Resend OTP in {timer}s
            </p>

          ) : (

            <button
              type="button"
              className="py-[5px] px-[10px] bg-transparent border-none text-[#ff655b] text-[14px] font-bold cursor-pointer transition-colors duration-200 ease-in-out hover:not-disabled:text-[#ff887f] hover:not-disabled:underline disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleResend}
              disabled={resendLoading}
            >
              {resendLoading ? "Sending..." : "Resend OTP"}
            </button>

          )}

        </div>

        {/* Login Navigation */}

        <p className="flex justify-center items-center gap-[6px] mt-[30px] mb-0 text-[#a5a5ad] text-[13px]">

          Already verified?

          <Link
            to="/login"
            className="text-[#ff655b] font-bold no-underline transition-colors duration-200 ease-in-out hover:text-[#ff887f] hover:underline"
          >
            Login
          </Link>

        </p>

      </div>

    </div>

  );

}

export default OTP;
