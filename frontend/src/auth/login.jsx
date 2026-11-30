
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Music2,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../style/login.css";

function Login() {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle input changes
  const handleChange = (e) => {

    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));

  };

  // Handle login form submission
  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");
    setSuccess("");

    // Check empty fields
    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {

      setLoading(true);

      // Connect to backend Login API
      const response = await fetch(
  "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password
          })
        }
      );

      const data = await response.json();

      // Login successful
if (response.ok && data.success) {

  // Get token from backend response
  const token = data.token;

  if (!token) {
    setError("Login successful, but authentication token is missing.");
    console.log("Backend response:", data);
    return;
  }

  // Save token
  localStorage.setItem("rhythm-token", data.token);

  // Save user details if backend returns them
  if (data.user) {
    localStorage.setItem(
      "rhythm-user",
      JSON.stringify(data.user)
    );
  }

  setSuccess("Login successful!");

  console.log("Logged in user:", data.user);

  // Navigate to home and replace login history
  navigate("/home", { replace: true });

} else {

  setError(data.message || "Login failed");

}

    } catch (error) {

      console.log("Login Error:", error);

      setError("Unable to connect to server.");

    } finally {

      setLoading(false);

    }

  };

  return (

    <div className="auth-container">

      <div className="auth-card">

        {/* Logo */}

        <div className="auth-logo">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1>Welcome Back</h1>

        <p className="auth-subtitle">
          Login to your RhyThm account
        </p>

        <form onSubmit={handleSubmit}>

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

          {/* Password */}

          <div className="form-group">

            <div className="password-label">

              <label>Password</label>

              <Link to="/forgot-password">
                Forgot Password?
              </Link>

            </div>

            <div className="input-wrapper">

              <LockKeyhole className="input-icon" size={19} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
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

          {/* Remember Me */}

          <div className="remember-row">

            <input
              type="checkbox"
              id="remember"
            />

            <label htmlFor="remember">
              Remember me
            </label>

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

          {/* Login Button */}

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >

            {loading ? "Logging in..." : "Login"}

            {!loading && (
              <ArrowRight size={19} />
            )}

          </button>

        </form>

        {/* Signup Navigation */}

        <p className="auth-footer">

          Don't have an account?

          <Link to="/signup">
            Create Account
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Login;
