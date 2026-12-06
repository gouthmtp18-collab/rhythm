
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
    <div className="min-h-screen w-full flex items-center justify-center px-4 py-8 bg-[radial-gradient(ellipse_at_top,rgba(255,81,69,0.12),transparent_55%),#0d0e10] text-zinc-100">
      <div className="w-full max-w-[440px] rounded-2xl bg-[#1c1c20] border border-[#2d2d34] p-7 sm:p-10 shadow-2xl">
        {/* Logo */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5145]/12 border border-[#ff5145]/25 text-[#ff5145]">
          <Music2 size={30} />
        </div>

        {/* Heading */}
        <h1 className="text-center text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Welcome Back
        </h1>

        <p className="mt-2 mb-7 text-center text-sm text-zinc-400">
          Login to your RhyThm account
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-200">
              Email Address
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <Mail size={18} className="shrink-0" />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-200">
                Password
              </label>

              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#ff655b] hover:text-[#ff837b] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              id="remember"
              className="h-4 w-4 accent-[#ff5145] cursor-pointer rounded"
            />

            <label
              htmlFor="remember"
              className="text-sm text-zinc-400 cursor-pointer select-none"
            >
              Remember me
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <p className="rounded-lg border border-[#ff5145]/30 bg-[#ff5145]/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#ff7770]">
              {error}
            </p>
          )}

          {/* Success Message */}
          {success && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-400">
              {success}
            </p>
          )}

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ff5145] text-sm font-bold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Logging in..." : "Login"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* Signup Navigation */}
        <p className="mt-7 text-center text-sm text-zinc-400">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="font-semibold text-[#ff655b] hover:text-[#ff837b] hover:underline"
          >
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );

}

export default Login;
