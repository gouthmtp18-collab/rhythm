
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Music2,
  User,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../style/signup.css";

function Signup() {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    terms: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle input changes
  const handleChange = (e) => {

    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));

  };

  // Handle Signup
  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");

    // Check empty fields
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.password ||
      !form.confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    // Password validation
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (!/[A-Z]/.test(form.password)) {
      setError("Password must contain at least one uppercase letter.");
      return;
    }

    const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
    if (![...form.password].some((char) => specialCharacters.includes(char))) {
      setError("Password must contain at least one special character.");
      return;
    }

    // Confirm password
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // Terms validation
    if (!form.terms) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    try {

      setLoading(true);

      // Connect React with Node.js Backend
      const response = await fetch(
        "http://localhost:5000/api/auth/send-otp",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            password: form.password
          })
        }
      );

      // Get backend response
      const responseText = await response.text();

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Invalid server response. Check backend server.js."
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Signup failed");
      }

      

      // Navigate to Login
    alert(data.message);

// Navigate to OTP verification page
navigate("/otp", {
  state: {
    email: form.email.trim().toLowerCase()
  }
});

    } catch (error) {

      console.error("Signup Error:", error);

      setError(
        error.message || "Unable to connect to server."
      );

    } finally {

      setLoading(false);

    }

  };

  return (

    <div className="auth-container">

      <div className="auth-card signup-card">

        {/* Logo */}

        <div className="auth-logo">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1>Create Account</h1>

        <p className="auth-subtitle">
          Join RhyThm and discover your musical world
        </p>

        <form onSubmit={handleSubmit}>

          {/* Full Name */}

          <div className="form-group">

            <label>Full Name</label>

            <div className="input-wrapper">

              <User className="input-icon" size={19} />

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />

            </div>

          </div>

          {/* Email */}

          <div className="form-group">

            <label>Email Address</label>

            <div className="input-wrapper">

              <Mail className="input-icon" size={19} />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />

            </div>

          </div>

          {/* Phone */}

          <div className="form-group">

            <label>Phone Number</label>

            <div className="input-wrapper">

              <Phone className="input-icon" size={19} />

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
              />

            </div>

          </div>

          {/* Password */}

          <div className="form-group">

            <label>Password</label>

            <div className="input-wrapper">

              <LockKeyhole className="input-icon" size={19} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >

                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}

              </button>

            </div>

          </div>

          {/* Confirm Password */}

          <div className="form-group">

            <label>Confirm Password</label>

            <div className="input-wrapper">

              <LockKeyhole className="input-icon" size={19} />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >

                {showConfirmPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}

              </button>

            </div>

          </div>

          {/* Terms and Conditions */}

          <div className="remember-row">

            <input
              type="checkbox"
              name="terms"
              id="terms"
              checked={form.terms}
              onChange={handleChange}
            />

            <label htmlFor="terms">
              I agree to the Terms and Conditions
            </label>

          </div>

          {/* Error Message */}

          {error && (
            <p className="error-message">
              {error}
            </p>
          )}

          {/* Signup Button */}

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >

            {loading ? "Creating Account..." : "Create Account"}

            {!loading && <ArrowRight size={19} />}

          </button>

        </form>

        {/* Login Navigation */}

        <p className="auth-footer">

          Already have an account?

          <Link to="/login">
            Login
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Signup;
