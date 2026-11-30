
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Music2, Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";
import "../style/admincss/adminLogin.css";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid admin credentials");
        return;
      }

      if (data.admin?.role !== "admin") {
        setError("Only administrators can access this page");
        return;
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem(
        "adminData",
        JSON.stringify(data.admin)
      );

      navigate("/admin/dashboard");
    } catch (error) {
      console.error("Admin login error:", error);
      setError("Cannot connect to backend. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-logo">
          <Music2 size={28} />
        </div>

        <h1>RHYTHM</h1>
        <p className="admin-login-brand-text">
          YOUR SOUND. YOUR STYLE.
        </p>

        <h2>Admin Login</h2>
        <p className="admin-login-description">
          Sign in to manage your store
        </p>

        <form onSubmit={handleLogin}>
          <div className="admin-login-field">
            <label>Email Address</label>

            <div className="admin-login-input">
              <Mail size={18} />

              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="admin-login-field">
            <label>Password</label>

            <div className="admin-login-input">
              <LockKeyhole size={18} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="admin-login-error">{error}</p>
          )}

          <button
            type="submit"
            className="admin-login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Login as Admin"}
          </button>
        </form>

        <p className="admin-login-bottom">
          Authorized administrators only
        </p>
      </div>
    </div>
  );
}

export default AdminLogin;
