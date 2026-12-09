
import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

import {
  Music2,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

function ResetPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  // Get token and email from the reset link
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async (e) => {
    e.preventDefault();

    setMessage("");

    if (!token || !email) {
      setMessage("Invalid or missing reset link.");
      return;
    }

    if (newPassword.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/reset-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            token,
            newPassword
          })
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        setMessage(data.message || "Unable to reset password.");
        showToast({
          type: "error",
          title: "Reset Failed",
          message: data.message || "Unable to reset password.",
        });
        return;
      }

      setMessage("Password reset successfully!");
      showToast({
        type: "success",
        title: "Password Updated",
        message: "Password reset successfully! Redirecting to login...",
      });

      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (error) {
      console.log("Reset Password Error:", error);
      setMessage("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex justify-center items-center py-[40px] px-[20px] max-[600px]:py-[25px] max-[600px]:px-[16px] bg-[radial-gradient(circle_at_50%_25%,rgba(255,76,61,0.09),transparent_45%),#0e0e10] font-['Poppins',sans-serif] text-[#e7e7eb]">
      <div className="w-full max-w-[480px] p-[40px] max-[600px]:py-[30px] max-[600px]:px-[22px] rounded-[9px] bg-[#1c1c20] border border-[rgba(255,255,255,0.025)] shadow-[0_15px_45px_rgba(0,0,0,0.3)] text-center">

        <div className="flex justify-center items-center gap-[10px] mb-[30px] text-[#ff5145] text-[23px] font-extrabold tracking-[1px]">
          <Music2 size={30} />
          <span className="text-[#ff5145]">RHYTHM</span>
        </div>

        <div className="w-[60px] h-[60px] flex justify-center items-center mx-auto mb-[20px] rounded-full bg-[rgba(255,81,69,0.12)] text-[#ff5145] border border-[rgba(255,81,69,0.2)]">
          <LockKeyhole size={28} />
        </div>

        <h2 className="text-[32px] max-[600px]:text-[27px] font-bold leading-[1.3] text-[#e7e7eb] mb-[12px]">
          Create New Password
        </h2>

        <p className="text-[14px] max-[600px]:text-[13px] leading-[1.7] text-[#b5b5bd] mb-[32px]">
          Enter your new password below to secure your RHYTHM account.
        </p>

        <form onSubmit={handleResetPassword} className="w-full text-left">

          <label className="block text-[14px] font-medium text-[#e2e2e6] mb-[9px] mt-[20px]">
            New Password
          </label>

          <div className="w-full h-[48px] flex items-center gap-[12px] px-[15px] bg-[#202024] border border-transparent rounded-[5px] text-[#bfc0c8] transition-all duration-300 ease-in-out focus-within:border-[#ff5145] focus-within:shadow-[0_0_0_3px_rgba(255,81,69,0.08)]">
            <LockKeyhole size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="flex-1 w-full border-none outline-none bg-transparent text-[#eeeeef] text-[14px] font-[inherit] placeholder:text-[#77777f]"
            />

            <button
              type="button"
              className="flex items-center justify-center border-none outline-none bg-transparent text-[#bfc0c8] cursor-pointer transition-all duration-300 ease-in-out hover:text-[#ff5145]"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label className="block text-[14px] font-medium text-[#e2e2e6] mb-[9px] mt-[20px]">
            Confirm Password
          </label>

          <div className="w-full h-[48px] flex items-center gap-[12px] px-[15px] bg-[#202024] border border-transparent rounded-[5px] text-[#bfc0c8] transition-all duration-300 ease-in-out focus-within:border-[#ff5145] focus-within:shadow-[0_0_0_3px_rgba(255,81,69,0.08)]">
            <LockKeyhole size={18} />

            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="flex-1 w-full border-none outline-none bg-transparent text-[#eeeeef] text-[14px] font-[inherit] placeholder:text-[#77777f]"
            />

            <button
              type="button"
              className="flex items-center justify-center border-none outline-none bg-transparent text-[#bfc0c8] cursor-pointer transition-all duration-300 ease-in-out hover:text-[#ff5145]"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            className="w-full h-[55px] mt-[30px] flex items-center justify-center gap-[10px] border-none rounded-[5px] bg-[#ff5145] text-[#160b09] text-[17px] max-[600px]:text-[15px] font-bold font-[inherit] cursor-pointer transition-all duration-300 ease-in-out shadow-[0_8px_18px_rgba(255,81,69,0.16)] hover:not-disabled:bg-[#ff665b] hover:not-disabled:-translate-y-[2px] hover:not-disabled:shadow-[0_10px_25px_rgba(255,81,69,0.25)] disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
            disabled={loading}
          >
            {loading ? "Updating..." : "Reset Password"}
            {!loading && <ArrowRight size={18} />}
          </button>

          {message && (
            <p
              className="mt-[18px] text-center text-[13px] leading-[1.5] text-[#ff665b]"
              role="status"
            >
              {message}
            </p>
          )}

        </form>

        <Link
          to="/login"
          className="inline-block mt-[28px] text-[#c5c5cc] text-[13px] font-medium no-underline transition-all duration-300 ease-in-out hover:text-[#ff5145]"
        >
          Back to Login
        </Link>

      </div>
    </div>
  );
}

export default ResetPassword;
