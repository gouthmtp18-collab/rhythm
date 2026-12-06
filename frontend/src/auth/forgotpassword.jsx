
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Music2,
  Mail,
  ArrowRight,
  ArrowLeft
} from "lucide-react";

function ForgotPassword() {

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

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Something went wrong");
        return;
      }

      setMessage(data.message);

    } catch (error) {
      console.error("Forgot Password Error:", error);
      setMessage("Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-10 bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,77,61,0.08),transparent_55%),#0e0e10] text-[#e5e5e8]">
      <div className="w-full max-w-[480px] rounded-[9px] bg-[#1c1c20] border border-[#252529] p-7 sm:p-10 text-center shadow-[0_15px_45px_rgba(0,0,0,0.3)]">
        {/* Logo */}
        <div className="mb-9 flex items-center justify-center gap-2.5 text-[25px] font-bold text-[#ff5548]">
          <Music2 size={32} />
          <span>Music</span>
        </div>

        {/* Icon */}
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#ff5548]/12 text-[#ff5548]">
          <Mail size={30} />
        </div>

        {/* Heading */}
        <h1 className="mb-4 text-[27px] sm:text-[34px] font-bold text-[#e7e7eb]">
          Forgot Password?
        </h1>

        <p className="mb-9 text-[13px] sm:text-[15px] leading-relaxed text-[#b4b4bd]">
          Don't worry! Enter your registered email address
          and we'll help you reset your password.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="text-left">
          <label
            htmlFor="forgot-email"
            className="mb-2.5 block text-sm text-[#dedee3]"
          >
            Email Address
          </label>

          <div className="flex h-[50px] items-center gap-3 rounded-[5px] border border-transparent bg-[#202024] px-4 text-[#bdbdc6] transition focus-within:border-[#ff5548]">
            <Mail size={19} className="shrink-0" />

            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-full w-full border-none bg-transparent text-sm text-white placeholder-[#777780] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex h-[55px] w-full items-center justify-center gap-2.5 rounded-[5px] bg-[#ff5548] text-[17px] font-bold text-[#160c0b] transition hover:bg-[#ed463b] hover:shadow-[0_8px_20px_rgba(255,85,72,0.2)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Sending..." : "Send Reset Link"}
            {!loading && <ArrowRight size={19} />}
          </button>
        </form>

        {/* Message */}
        {message && (
          <p className="mt-4.5 text-sm text-[#ff776c]">
            {message}
          </p>
        )}

        {/* Back to Login */}
        <Link
          to="/login"
          className="mt-7 inline-flex items-center justify-center gap-2 text-sm text-[#d0a9a5] transition hover:text-[#ff5548]"
        >
          <ArrowLeft size={18} />
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
