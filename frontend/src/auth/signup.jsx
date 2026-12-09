
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";
import GoogleAuthButton from "../components/GoogleAuthButton";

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
  const { showToast } = useToast();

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
       const handleSubmit = async (e)=>{
           e.preventDefault();
           setError("");
           // empty Validation
           if(
              !form.name.trim() ||
              !form.email.trim() ||
              !form.phone.trim() ||
              !form.password ||
              !form.confirmPassword
           ) {
            setError("Pls fill all fields");
            return;
           }
           //name Validation
           const nameRegex = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;
           if (!nameRegex.test(form.name.trim())){
            setError("Enter correct name")
            return;

           }
           //email validation
           const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
           if(!emailRegex.test(form.email.trim())){
            setError("Enter the correct email")
            return;
           }

           // phone Validation
           const phoneRegex = /^[6-9]\d{9}$/;
           if (!phoneRegex.test(form.phone.trim())){
            setError("Enter the correct number")
            return;
           }

           //password Validation
             if(form.password.length <6){
              setError("Password Must be 6 characters")
              return;
             }

             if(!/[A-Z]/.test(form.password)){
              setError("Password must be contain one Uppercase letter")
              return;
             }
             const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
            if(![...form.password].some((char)=> 
              specialCharacters.includes(char)
            )){
              setError("Atleast a special Characters")
              return ;
            }
            if(form.password !== form.confirmPassword){
              setError("password is not match")
              return;
            }

            //term Validation

            if(!form.terms){
              setError("pls accept the terms and condition")
              return ;
            }
            try {
          setLoading(true);

  const SignupDetails = {
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    password: form.password
  };

  const response1 = await fetch(
    "http://localhost:5000/api/auth/signup",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(SignupDetails)
    }
  );

  const data1 = await parseJsonResponse(response1);

  if (!response1.ok || !data1.success) {
    throw new Error(data1.message || "Unable to send verification OTP");
  }

  const normalizedEmail = SignupDetails.email.toLowerCase();
  sessionStorage.setItem("rhythm-otp-email", normalizedEmail);

  showToast({
    type: "success",
    title: "OTP Sent",
    message: `Verification code sent to ${normalizedEmail}.`,
  });

  navigate("/otp", {
    state: {
      email: normalizedEmail
    }
  });

} catch (error) {
  setError(error.message || "Something went wrong");
  showToast({
    type: "error",
    title: "Signup Error",
    message: error.message || "Something went wrong",
  });

} finally {
  setLoading(false);
}
       }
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

            {loading ? "Sending OTP..." : "Create Account"}

            {!loading && <ArrowRight size={19} />}

          </button>

        </form>

        <GoogleAuthButton mode="signup" />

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
