
import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";

import {
  Music2,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../style/resetpassword.css";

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
    <div className="reset-container">
      <div className="reset-card">

        <div className="reset-logo">
          <Music2 size={30} />
          <span>RHYTHM</span>
        </div>

        <div className="reset-icon">
          <LockKeyhole size={28} />
        </div>

        <h2>Create New Password</h2>

        <p className="reset-description">
          Enter your new password below to secure your RHYTHM account.
        </p>

        <form onSubmit={handleResetPassword}>

          <label>New Password</label>

          <div className="reset-input-box">
            <LockKeyhole size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="reset-eye"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label>Confirm Password</label>

          <div className="reset-input-box">
            <LockKeyhole size={18} />

            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="reset-eye"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            className="reset-submit"
            disabled={loading}
          >
            {loading ? "Updating..." : "Reset Password"}
            {!loading && <ArrowRight size={18} />}
          </button>

          {message && (
            <p className="reset-message" role="status">
              {message}
            </p>
          )}

        </form>

        <Link to="/login" className="reset-back-login">
          Back to Login
        </Link>

      </div>
    </div>
  );
}

export default ResetPassword;
