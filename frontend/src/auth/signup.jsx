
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

      const otpResponse = await fetch(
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

      if (!otpResponse.ok) {
        const otpText = await otpResponse.text();
        let otpData = {};
        try {
          otpData = otpText ? JSON.parse(otpText) : {};
        } catch {
          otpData = {};
        }
        throw new Error(otpData.message || "Account created, but failed to send OTP");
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

    <div className="min-h-screen flex flex-col items-center justify-center py-[40px] px-[20px] max-[500px]:py-[25px] max-[500px]:px-[15px] bg-[radial-gradient(circle_at_center,#211719_0%,#0d0d0f_65%)] font-[Arial,sans-serif] text-[#e8e8eb]">

      <div className="w-full max-w-[520px] p-[40px] max-[500px]:py-[25px] max-[500px]:px-[20px] bg-[#1c1c20] rounded-[9px] text-center">

        {/* Logo */}

        <div className="text-[#ff5145] mb-[20px] flex justify-center">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1 className="text-[40px] max-[500px]:text-[30px] font-bold text-[#eeeeef] mb-[12px]">
          Create Account
        </h1>

        <p className="text-[#b8b8c0] text-[15px] leading-[1.6] mb-[35px]">
          Join RhyThm and discover your musical world
        </p>

        <form onSubmit={handleSubmit}>

          {/* Full Name */}

          <div className="text-left mb-[18px]">

            <label className="block text-[14px] mb-[8px] text-[#dedee2]">
              Full Name
            </label>

            <div className="flex items-center h-[48px] px-[15px] gap-[12px] bg-[#222226] rounded-[5px] border border-transparent focus-within:border-[#ff5145]">

              <User className="text-[#b8b8c0] shrink-0" size={19} />

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className="w-full bg-transparent border-none outline-none text-white text-[15px] placeholder:text-[#888892]"
              />

            </div>

          </div>

          {/* Email */}

          <div className="text-left mb-[18px]">

            <label className="block text-[14px] mb-[8px] text-[#dedee2]">
              Email Address
            </label>

            <div className="flex items-center h-[48px] px-[15px] gap-[12px] bg-[#222226] rounded-[5px] border border-transparent focus-within:border-[#ff5145]">

              <Mail className="text-[#b8b8c0] shrink-0" size={19} />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className="w-full bg-transparent border-none outline-none text-white text-[15px] placeholder:text-[#888892]"
              />

            </div>

          </div>

          {/* Phone */}

          <div className="text-left mb-[18px]">

            <label className="block text-[14px] mb-[8px] text-[#dedee2]">
              Phone Number
            </label>

            <div className="flex items-center h-[48px] px-[15px] gap-[12px] bg-[#222226] rounded-[5px] border border-transparent focus-within:border-[#ff5145]">

              <Phone className="text-[#b8b8c0] shrink-0" size={19} />

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
                className="w-full bg-transparent border-none outline-none text-white text-[15px] placeholder:text-[#888892]"
              />

            </div>

          </div>

          {/* Password */}

          <div className="text-left mb-[18px]">

            <label className="block text-[14px] mb-[8px] text-[#dedee2]">
              Password
            </label>

            <div className="flex items-center h-[48px] px-[15px] gap-[12px] bg-[#222226] rounded-[5px] border border-transparent focus-within:border-[#ff5145]">

              <LockKeyhole className="text-[#b8b8c0] shrink-0" size={19} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                required
                className="w-full bg-transparent border-none outline-none text-white text-[15px] placeholder:text-[#888892]"
              />

              <button
                type="button"
                className="flex items-center bg-transparent border-none text-[#b8b8c0] cursor-pointer transition-colors duration-200 ease-in-out hover:text-[#ffffff]"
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

          <div className="text-left mb-[18px]">

            <label className="block text-[14px] mb-[8px] text-[#dedee2]">
              Confirm Password
            </label>

            <div className="flex items-center h-[48px] px-[15px] gap-[12px] bg-[#222226] rounded-[5px] border border-transparent focus-within:border-[#ff5145]">

              <LockKeyhole className="text-[#b8b8c0] shrink-0" size={19} />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
                className="w-full bg-transparent border-none outline-none text-white text-[15px] placeholder:text-[#888892]"
              />

              <button
                type="button"
                className="flex items-center bg-transparent border-none text-[#b8b8c0] cursor-pointer transition-colors duration-200 ease-in-out hover:text-[#ffffff]"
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

          <div className="flex items-center gap-[10px] my-[20px] text-[13px] text-[#b8b8c0]">

            <input
              type="checkbox"
              name="terms"
              id="terms"
              checked={form.terms}
              onChange={handleChange}
              className="w-[16px] h-[16px] accent-[#ff5145] cursor-pointer"
            />

            <label htmlFor="terms" className="cursor-pointer">
              I agree to the Terms and Conditions
            </label>

          </div>

          {/* Error Message */}

          {error && (
            <p className="text-[#ff5145] text-[13px] mb-[15px]">
              {error}
            </p>
          )}

          {/* Signup Button */}

          <button
            type="submit"
            className="w-full h-[55px] flex justify-center items-center gap-[10px] bg-[#ff5145] text-[#111] border-none rounded-[5px] text-[18px] font-bold cursor-pointer transition-all duration-300 hover:bg-[#ff695e] hover:-translate-y-[2px] disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={loading}
          >

            {loading ? "Creating Account..." : "Create Account"}

            {!loading && <ArrowRight size={19} />}

          </button>

        </form>

        {/* Login Navigation */}

        <p className="mt-[28px] text-[13px] text-[#b8b8c0]">

          Already have an account?

          <Link
            to="/login"
            className="text-[#ffffff] no-underline ml-[8px] font-bold hover:text-[#ff5145]"
          >
            Login
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Signup;
