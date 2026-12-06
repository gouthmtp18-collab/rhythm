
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
    <div className="min-h-screen w-full flex items-center justify-center px-4 py-10 bg-[radial-gradient(circle_at_center,#211719_0%,#0d0d0f_65%)] text-zinc-200">
      <div className="w-full max-w-[460px] rounded-2xl bg-[#1c1c20] border border-[#2f2f36] p-7 sm:p-10 shadow-2xl">
        {/* Logo */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5145]/12 border border-[#ff5145]/25 text-[#ff5145]">
          <Music2 size={30} />
        </div>

        {/* Heading */}
        <h1 className="text-center text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Create Account
        </h1>

        <p className="mt-2 mb-7 text-center text-sm text-zinc-400">
          Join RhyThm and discover your musical world
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Full Name
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <User size={18} className="shrink-0" />

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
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

          {/* Phone */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Phone Number
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <Phone size={18} className="shrink-0" />

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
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

          {/* Confirm Password */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Confirm Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#34343c] bg-[#141418] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              name="terms"
              id="terms"
              checked={form.terms}
              onChange={handleChange}
              className="h-4 w-4 accent-[#ff5145] cursor-pointer rounded"
            />

            <label
              htmlFor="terms"
              className="text-sm text-zinc-400 cursor-pointer select-none"
            >
              I agree to the Terms and Conditions
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <p className="rounded-lg border border-[#ff5145]/30 bg-[#ff5145]/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#ff7770]">
              {error}
            </p>
          )}

          {/* Signup Button */}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ff5145] text-sm font-bold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Creating Account..." : "Create Account"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* Login Navigation */}
        <p className="mt-7 text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-[#ff655b] hover:text-[#ff837b] hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );

}

export default Signup;
