
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Music2,
  Mail,
  ArrowRight,
  ArrowLeft
} from "lucide-react";

import "../style/forgotpassword.css";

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
    <div className="forgot-container">

      <div className="forgot-card">

        {/* Logo */}
        <div className="forgot-logo">
          <Music2 size={32} />
          <span>Music</span>
        </div>

        {/* Icon */}
        <div className="forgot-icon">
          <Mail size={30} />
        </div>

        {/* Heading */}
        <h1>Forgot Password?</h1>

        <p className="forgot-description">
          Don't worry! Enter your registered email address
          and we'll help you reset your password.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit}>

          <label htmlFor="forgot-email">
            Email Address
          </label>

          <div className="forgot-input-box">
            <Mail size={19} />

            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="forgot-submit"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
            {!loading && <ArrowRight size={19} />}
          </button>

        </form>

        {/* Message */}
        {message && (
          <p className="forgot-message">
            {message}
          </p>
        )}

        {/* Back to Login */}
        <Link to="/login" className="back-login">
          <ArrowLeft size={18} />
          Back to Login
        </Link>

      </div>

    </div>
  );
}

export default ForgotPassword;
