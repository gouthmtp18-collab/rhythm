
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
  ArrowRight,
  X,
  ShieldCheck,
} from "lucide-react";
import "../components/modal"

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [otp, setOtp] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Regex
  const nameRegex = /^[\p{L}\s]+$/u;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[6-9]\d{9}$/;

  // Handle input changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Validate form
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

    if (!nameRegex.test(form.name.trim())) {
      return "Name should contain only letters and spaces";
    }

    if (!emailRegex.test(form.email)) {
      return "Enter a valid email address";
    }

    if (!phoneRegex.test(form.phone)) {
      return "Enter a valid 10-digit Indian mobile number";
    }

    if (form.password.length < 8) {
      return "Password must contain at least 8 characters";
    }

    if (
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/[0-9]/.test(form.password) ||
      !/[!@#$%^&*(),.?":{}|<>]/.test(form.password)
    ) {
      return "Password must contain uppercase, lowercase, number and special character";
    }

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match";
    }

    return null;
  };

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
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
        "http://localhost:5000/api/auth/send-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: form.email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to send OTP");
      }

      setShowModal(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async () => {
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Enter a valid 6-digit OTP");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/verify-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: form.email,
            otp: otp,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed");
      }

      // Step 3: Create account after OTP verification
      const signupResponse = await fetch(
        "http://localhost:5000/api/auth/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
          }),
        }
      );

      const signupData = await signupResponse.json();

      if (!signupResponse.ok) {
        throw new Error(signupData.message || "Signup failed");
      }

      setShowModal(false);
      alert("Account created successfully!");
      navigate("/login");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">

      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 md:px-16 py-5 border-b border-white/10">

        <Link to="/" className="flex items-center gap-2">
          <Music2 className="text-red-500" size={28} />
          <span className="text-xl font-bold tracking-wide">
            MUSIC STORE
          </span>
        </Link>

        <Link
          to="/login"
          className="text-sm text-gray-300 hover:text-red-400 transition"
        >
          Already have an account?
          <span className="text-red-500 ml-1 font-semibold">
            Login
          </span>
        </Link>

      </nav>

      {/* Signup Section */}
      <div className="flex items-center justify-center px-4 py-10 md:py-14">

        <div className="w-full max-w-5xl grid md:grid-cols-2 bg-[#2b202b] rounded-3xl overflow-hidden border border-white/10 shadow-2xl">

          {/* Left Side */}
          <div className="hidden md:flex flex-col justify-center items-center p-10 bg-white text-black">

            <Music2 size={65} className="text-red-500 mb-6" />

            <h1 className="text-4xl font-extrabold text-center">
              ROCK
              <span className="text-red-500"> ON</span>
            </h1>

            <p className="text-gray-400 mt-4 text-center text-lg">
              Unleash Your Sound
            </p>

            <div className="mt-10 text-center">
              <h2 className="text-2xl font-bold">
                Join Our Music Community
              </h2>

              <p className="text-gray-400 mt-3 leading-7">
                Discover your favorite instruments,
                explore new sounds and start your
                musical journey with us.
              </p>
            </div>

            <div className="mt-10 flex gap-4 text-red-400">
              <Music2 size={25} />
              <Music2 size={35} />
              <Music2 size={25} />
            </div>

          </div>

          {/* Right Side - Form */}
          <div className="p-6 sm:p-10 md:p-12 bg-[#171717]">

            <div className="mb-8">
              <h2 className="text-3xl font-bold">
                Create Account
              </h2>

              <p className="text-gray-400 mt-2">
                Sign up and start your musical journey.
              </p>
            </div>

            <form onSubmit={handleSendOtp} className="space-y-5">

              {/* Name */}
              <div>
                <label className="block text-sm mb-2 text-gray-300">
                  Full Name
                </label>

                <div className="flex items-center bg-[#211820] border border-white/10 rounded-xl px-4 focus-within:border-red-500 transition">
                  <User size={19} className="text-red-400" />

                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full bg-transparent p-3 outline-none text-white placeholder-gray-500"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm mb-2 text-gray-300">
                  Email Address
                </label>

                <div className="flex items-center bg-[#211820] border border-white/10 rounded-xl px-4 focus-within:border-red-500 transition">
                  <Mail size={19} className="text-red-400" />

                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full bg-transparent p-3 outline-none text-white placeholder-gray-500"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm mb-2 text-gray-300">
                  Phone Number
                </label>

                <div className="flex items-center bg-[#211820] border border-white/10 rounded-xl px-4 focus-within:border-red-500 transition">
                  <Phone size={19} className="text-red-400" />

                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter 10-digit number"
                    value={form.phone}
                    onChange={handleChange}
                    maxLength={10}
                    className="w-full bg-transparent p-3 outline-none text-white placeholder-gray-500"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm mb-2 text-gray-300">
                  Password
                </label>

                <div className="flex items-center bg-[#211820] border border-white/10 rounded-xl px-4 focus-within:border-red-500 transition">
                  <LockKeyhole size={19} className="text-red-400" />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Create password"
                    value={form.password}
                    onChange={handleChange}
                    className="w-full bg-transparent p-3 outline-none text-white placeholder-gray-500"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-400 hover:text-red-400"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm mb-2 text-gray-300">
                  Confirm Password
                </label>

                <div className="flex items-center bg-[#211820] border border-white/10 rounded-xl px-4 focus-within:border-red-500 transition">
                  <LockKeyhole size={19} className="text-red-400" />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-transparent p-3 outline-none text-white placeholder-gray-500"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="text-gray-400 hover:text-red-400"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && !showModal && (
                <p className="text-red-400 text-sm">
                  {error}
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-red-600/20 transition duration-300"
              >
                {loading ? "Please wait..." : "Send OTP"}
                {!loading && <ArrowRight size={19} />}
              </button>

            </form>

            <p className="text-center text-gray-400 text-sm mt-7">
              Already have an account?
              <Link
                to="/login"
                className="text-red-400 hover:text-red-300 ml-1 font-semibold"
              >
                Sign In
              </Link>
            </p>

          </div>
        </div>
      </div>

      {/* OTP Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">

          <div className="relative w-full max-w-md bg-[#2b202b] border border-red-500/30 rounded-2xl p-7 shadow-2xl shadow-red-500/10">

            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setError("");
              }}
              className="absolute right-5 top-5 text-gray-400 hover:text-white"
            >
              <X size={22} />
            </button>

            <div className="flex justify-center mb-5">
              <div className="p-4 rounded-full bg-red-500/10">
                <ShieldCheck size={35} className="text-red-500" />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-center">
              Verify Your Email
            </h2>

            <p className="text-gray-400 text-sm text-center mt-3">
              Enter the 6-digit OTP sent to
              <span className="block text-red-400 mt-1">
                {form.email}
              </span>
            </p>

            <input
              type="text"
              maxLength={6}
              inputMode="numeric"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
              className="w-full mt-7 bg-[#211820] border border-white/10 focus:border-red-500 rounded-xl p-4 text-center text-2xl tracking-[12px] outline-none text-white"
            />

            {error && (
              <p className="text-red-400 text-sm mt-3 text-center">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={loading}
              className="w-full mt-6 bg-red-600 hover:bg-red-700 disabled:opacity-50 py-3.5 rounded-xl font-semibold transition"
            >
              {loading ? "Verifying..." : "Verify & Create Account"}
            </button>

            <p className="text-center text-gray-500 text-xs mt-5">
              Please check your email for the verification code.
            </p>

          </div>
        </div>
      )}

    </div>
  );
}

export default Signup;
