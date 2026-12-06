
import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";

import {
  Music2,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

function ResetPassword() {
  const navigate = useNavigate();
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

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to reset password.");
        return;
      }

      setMessage("Password reset successfully!");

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
    <div className="min-h-screen w-full flex items-center justify-center px-5 py-10 bg-[radial-gradient(circle_at_50%_25%,rgba(255,76,61,0.09),transparent_45%),#0e0e10] text-zinc-100">
      <div className="w-full max-w-[460px] rounded-2xl bg-[#1c1c20] border border-[#2d2d34] p-7 sm:p-10 text-center shadow-2xl">
        <div className="mb-6 flex items-center justify-center gap-2.5 text-2xl font-bold text-[#ff5548]">
          <Music2 size={30} />
          <span>RHYTHM</span>
        </div>

        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#ff5548]/12 text-[#ff5548]">
          <LockKeyhole size={28} />
        </div>

        <h2 className="mb-3 text-2xl font-bold text-white">
          Create New Password
        </h2>

        <p className="mb-7 text-sm leading-relaxed text-zinc-400">
          Enter your new password below to secure your RHYTHM account.
        </p>

        <form onSubmit={handleResetPassword} className="space-y-4 text-left">
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-200">
              New Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Toggle new password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-200">
              Confirm Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ff5145] text-sm font-bold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Updating..." : "Reset Password"}
            {!loading && <ArrowRight size={18} />}
          </button>

          {message && (
            <p
              className="mt-3 rounded-lg border border-[#ff5145]/30 bg-[#ff5145]/10 px-3.5 py-2.5 text-center text-sm text-[#ff7770]"
              role="status"
            >
              {message}
            </p>
          )}
        </form>

        <Link
          to="/login"
          className="mt-6 inline-block text-sm text-[#d0a9a5] transition hover:text-[#ff5548]"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default ResetPassword;
