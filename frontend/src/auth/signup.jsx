
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../style/tailwind.css";

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Form validation
  const validateForm = () => {
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.password ||
      !form.confirmPassword
    ) {
      return "Please fill all fields";
    }

    const nameRegex = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;

    if (!nameRegex.test(form.name.trim())) {
      return "Name must contain only letters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(form.email.trim())) {
      return "Enter a valid email";
    }

    const phoneRegex = /^[6-9]\d{9}$/;

    if (!phoneRegex.test(form.phone.trim())) {
      return "Enter a valid 10-digit Indian phone number";
    }

    if (form.password.length < 8) {
      return "Password must contain at least 8 characters";
    }

    if (!/[A-Z]/.test(form.password)) {
      return "Password must contain an uppercase letter";
    }

    if (!/[a-z]/.test(form.password)) {
      return "Password must contain a lowercase letter";
    }

    if (!/[0-9]/.test(form.password)) {
      return "Password must contain a number";
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(form.password)) {
      return "Password must contain a special character";
    }

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match";
    }

    return null;
  };

  // Handle signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/signup",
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed");
      }

      alert("Signup successful!");
      navigate("/login");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#211821] text-white px-4 py-5 md:px-10">

      {/* Main Container */}
      <div className="max-w-7xl mx-auto min-h-[calc(100vh-40px)]">

        {/* Navbar */}
        <nav className="flex items-center justify-between py-5 border-b border-white/10">

          <Link to="/signup" className="text-xl md:text-2xl font-extrabold tracking-wide">
            MUSIC <span className="text-[#F04444]">STORE.</span>
          </Link>

          <div className="hidden md:flex items-center gap-10 text-sm text-gray-300">
            <Link to="/" className="hover:text-[#F04444] transition">
              Home
            </Link>
            <a href="#about" className="hover:text-[#F04444] transition">
              About
            </a>
            <a href="#contact" className="hover:text-[#F04444] transition">
              Contact
            </a>
          </div>

          <Link
            to="/login"
            className="bg-[#E83D3D] hover:bg-[#C92D2D] px-6 py-2 rounded-full text-sm font-semibold shadow-[0_0_15px_#E83D3D55] transition"
          >
            Login
          </Link>

        </nav>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center py-12 lg:py-16">

          {/* Left Section */}
          <section className="relative flex flex-col justify-center min-h-[400px]">

            {/* Background glow */}
            <div className="absolute top-10 left-10 w-64 h-64 bg-red-600/10 blur-[100px] rounded-full" />

            <div className="relative z-10">

              <p className="text-[#F04444] uppercase tracking-[0.35em] text-xs font-bold mb-6">
                Welcome to Music Store
              </p>

              <h1 className="text-5xl md:text-7xl font-black leading-tight tracking-tight">
                YOUR MUSIC.
                <br />
                YOUR <span className="text-[#F04444]">WORLD.</span>
              </h1>

              <p className="text-gray-400 mt-7 max-w-md leading-7">
                Discover your sound. Explore premium instruments,
                professional equipment and accessories.
                Create your account and start your musical journey.
              </p>

              {/* Neon Banner */}
              <div className="mt-12 inline-flex items-center gap-5 border border-[#F04444] rounded-xl px-7 py-5 shadow-[0_0_20px_#F0444440,inset_0_0_15px_#F0444415]">
                <span className="text-4xl text-[#F04444]">♫</span>
                <div>
                  <p className="text-[#F04444] font-bold tracking-[0.2em]">
                    ROCK ON
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    UNLEASH YOUR SOUND
                  </p>
                </div>
              </div>

              {/* Feature cards */}
              <div className="grid grid-cols-3 gap-3 mt-12 max-w-lg">


              </div>

            </div>
          </section>

          {/* Right Signup Form */}
          <section className="w-full max-w-lg mx-auto">

            <div className="bg-[#2B202B] border border-white/10 rounded-2xl p-6 md:p-9 shadow-2xl">

              {/* Form Heading */}
              <div className="mb-8">
                <p className="text-[#F04444] text-xs font-bold tracking-[0.25em] mb-3">
                  JOIN THE COMMUNITY
                </p>

                <h2 className="text-3xl md:text-4xl font-extrabold">
                  Create Account
                </h2>

                <p className="text-gray-400 text-sm mt-2">
                  Sign up and discover your musical world.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Name */}
                <div>
                  <label className="block text-xs text-gray-300 mb-2 tracking-wider">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full bg-[#211821] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-[#F04444] focus:ring-2 focus:ring-[#F04444]/20 transition"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs text-gray-300 mb-2 tracking-wider">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full bg-[#211821] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-[#F04444] focus:ring-2 focus:ring-[#F04444]/20 transition"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs text-gray-300 mb-2 tracking-wider">
                    PHONE NUMBER
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter your phone number"
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full bg-[#211821] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-[#F04444] focus:ring-2 focus:ring-[#F04444]/20 transition"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs text-gray-300 mb-2 tracking-wider">
                    PASSWORD
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    className="w-full bg-[#211821] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-[#F04444] focus:ring-2 focus:ring-[#F04444]/20 transition"
                  />
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs text-gray-300 mb-2 tracking-wider">
                    CONFIRM PASSWORD
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-[#211821] border border-white/10 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-[#F04444] focus:ring-2 focus:ring-[#F04444]/20 transition"
                  />
                </div>

                {/* Show Password */}
                <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="accent-[#F04444] w-4 h-4"
                  />
                  Show Password
                </label>

                {/* Error */}
                {error && (
                  <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                    {error}
                  </p>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#E83D3D] hover:bg-[#C92D2D] text-white font-bold tracking-widest py-4 rounded-full shadow-[0_0_18px_#E83D3D40] hover:shadow-[0_0_25px_#E83D3D70] transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
                </button>

              </form>

              {/* Login */}
              <p className="text-center text-sm text-gray-400 mt-7">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-[#F04444] font-semibold hover:text-red-300 transition"
                >
                  Login
                </Link>
              </p>

            </div>
          </section>

        </div>

        {/* Footer */}
        <footer className="border-t border-white/10 py-6 text-center text-xs text-gray-500">
          © 2026 MUSIC STORE. ALL RIGHTS RESERVED.
        </footer>

      </div>
    </div>
  );
}

export default Signup;
