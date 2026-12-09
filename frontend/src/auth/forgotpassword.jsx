
import { useState } from "react";
import { Link } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

import {
  Music2,
  Mail,
  ArrowRight,
  ArrowLeft
} from "lucide-react";

function ForgotPassword() {

  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        "http://localhost:5000/api/auth/forgotpassword",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase()
          })
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        setMessage(data.message || "Something went wrong");
        showToast({
          type: "error",
          title: "Reset Failed",
          message: data.message || "Something went wrong",
        });
        return;
      }

      setMessage(data.message);
      showToast({
        type: "success",
        title: "Reset Link Sent",
        message: data.message || "Check your email for the password reset link.",
      });

    } catch (error) {
      console.error("Forgot Password Error:", error);
      setMessage("Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center py-[40px] px-[20px] bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,77,61,0.08),transparent_55%),#0e0e10] font-[Arial,sans-serif] text-[#e5e5e8]">

      <div className="w-full max-w-[480px] p-[40px] max-[480px]:py-[30px] max-[480px]:px-[22px] rounded-[9px] bg-[#1c1c20] border border-[#252529] text-center shadow-[0_15px_45px_rgba(0,0,0,0.3)]">

        {/* Logo */}
        <div className="flex justify-center items-center gap-[10px] mb-[35px] text-[#ff5548] text-[25px] font-bold">
          <Music2 size={32} />
          <span>Music</span>
        </div>

        {/* Icon */}
        <div className="w-[65px] h-[65px] mx-auto mb-[22px] flex justify-center items-center rounded-full bg-[rgba(255,85,72,0.12)] text-[#ff5548]">
          <Mail size={30} />
        </div>

        {/* Heading */}
        <h1 className="m-0 mb-[15px] text-[#e7e7eb] text-[34px] max-[480px]:text-[27px] font-bold">
          Forgot Password?
        </h1>

        <p className="m-0 mb-[35px] text-[#b4b4bd] text-[15px] max-[480px]:text-[13px] leading-[1.6]">
          Don't worry! Enter your registered email address
          and we'll help you reset your password.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="text-left">

          <label
            htmlFor="forgot-email"
            className="block mb-[10px] text-[#dedee3] text-[14px]"
          >
            Email Address
          </label>

          <div className="h-[50px] flex items-center gap-[12px] px-[15px] bg-[#202024] border border-transparent rounded-[5px] text-[#bdbdc6] transition-all duration-300 focus-within:border-[#ff5548]">
            <Mail size={19} />

            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full h-full border-none outline-none bg-transparent text-[#ffffff] text-[14px] placeholder:text-[#777780]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-[55px] mt-[25px] flex justify-center items-center gap-[10px] border-none rounded-[5px] bg-[#ff5548] text-[#160c0b] text-[17px] font-bold cursor-pointer transition-all duration-300 hover:bg-[#ed463b] hover:shadow-[0_8px_20px_rgba(255,85,72,0.2)] disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
            {!loading && <ArrowRight size={19} />}
          </button>

        </form>

        {/* Message */}
        {message && (
          <p className="mt-[18px] text-[#ff776c] text-[14px]">
            {message}
          </p>
        )}

        {/* Back to Login */}
        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-[8px] mt-[30px] text-[#d0a9a5] text-[14px] no-underline transition-all duration-300 hover:text-[#ff5548]"
        >
          <ArrowLeft size={18} />
          Back to Login
        </Link>

      </div>

    </div>
  );
}

export default ForgotPassword;
