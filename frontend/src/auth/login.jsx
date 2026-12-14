
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  clearLoginLockout,
  formatLockoutCountdown,
  getLoginLockoutRemainingSeconds,
  parseJsonResponse,
  saveLoginLockout,
} from "../context/apiHelper";
import { useToast } from "../context/toastContext";
import GoogleAuthButton from "../components/GoogleAuthButton";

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
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get("expired") === "1";

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() =>
    sessionExpired ? "Your session has expired. Please log in again." : ""
  );
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() =>
    getLoginLockoutRemainingSeconds("user")
  );
  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (lockSeconds <= 0) return;

    const timer = setInterval(() => {
      const remaining = getLoginLockoutRemainingSeconds("user");
      setLockSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        setError("");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lockSeconds]);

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

    if (isLocked) return;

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

      const data = await parseJsonResponse(response);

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
  clearLoginLockout("user");
  localStorage.setItem("rhythm-token", data.token);

  // Save user details if backend returns them
  if (data.user) {
    localStorage.setItem(
      "rhythm-user",
      JSON.stringify(data.user)
    );
  }

  setSuccess("Login successful!");
  showToast({
    type: "success",
    title: "Welcome Back",
    message: `Signed in as ${data.user?.name || form.email.trim()}.`,
  });

  // Navigate to home and replace login history
  navigate("/home", { replace: true });

} else {

  if (response.status === 429 || data.locked) {
    const remaining = saveLoginLockout(
      "user",
      data.lockUntil,
      data.retryAfterSeconds
    );
    setLockSeconds(remaining);
  }

  setError(data.message || "Login failed");
  showToast({
    type: "error",
    title:
      response.status === 429 || data.locked
        ? "Authentication Locked"
        : "Login Failed",
    message: data.message || "Login failed",
  });

}

    } catch (error) {

      console.log("Login Error:", error);

      setError("Unable to connect to server.");

    } finally {

      setLoading(false);

    }

  };

  return (

    <div className="min-h-screen w-full relative flex flex-col items-center justify-start pt-[145px] px-[20px] pb-[110px] max-[600px]:pt-[110px] max-[600px]:px-[16px] max-[600px]:pb-[110px] overflow-hidden font-['DM_Sans',sans-serif] bg-[radial-gradient(ellipse_at_50%_25%,rgba(115,43,39,0.18),transparent_48%),#0d0e10]">

      <div className="w-full max-w-[480px] max-[600px]:max-w-[440px] p-[40px] max-[600px]:py-[32px] max-[600px]:px-[25px] max-[380px]:py-[28px] max-[380px]:px-[19px] bg-[#1d1d21] border border-[rgba(255,255,255,0.025)] rounded-[9px] shadow-[0_20px_60px_rgba(0,0,0,0.25)] relative z-[1]">

        {/* Logo */}

        <div className="w-[48px] h-[48px] mx-auto mb-[18px] flex items-center justify-center bg-[#29292d] text-[#ff5548] rounded-full">
          <Music2 size={32} />
        </div>

        {/* Heading */}

        <h1 className="text-[#f0eff2] text-[40px] max-[600px]:text-[34px] max-[380px]:text-[30px] leading-[1.15] font-bold tracking-[-1.5px] text-center mb-[10px]">
          Welcome Back
        </h1>

        <p className="max-w-[390px] mx-auto mb-[58px] max-[600px]:mb-[38px] text-[#b8b6bf] text-center text-[14px] leading-[1.7]">
          Login to your RhyThm account
        </p>

        <form onSubmit={handleSubmit}>

          {/* Email */}

          <div className="mb-[18px]">

            <label className="block text-[#e2e0e5] text-[14px] mb-[9px] font-medium">
              Email Address
            </label>

            <div className="w-full min-h-[48px] flex items-center bg-[#222226] border border-transparent rounded-[5px] overflow-hidden transition-all duration-250 focus-within:border-[#ff5548] focus-within:shadow-[0_0_0_2px_rgba(255,85,72,0.10)]">

              <Mail className="text-[#c3c1ca] shrink-0 mx-[13px]" size={19} />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                disabled={isLocked}
                required
                className="w-full h-[48px] px-[10px] border-none outline-none bg-transparent text-[#f1f0f3] font-['DM_Sans',sans-serif] text-[14px] placeholder:text-[#77767f] disabled:opacity-50"
              />

            </div>

          </div>

          {/* Password */}

          <div className="mb-[18px]">

            <div className="flex justify-between items-center mb-[9px]">

              <label className="block text-[#e2e0e5] text-[14px] font-medium">
                Password
              </label>

              <Link
                to="/forgot-password"
                className="text-[#ff5548] text-[13px] no-underline hover:text-[#ff8077] hover:underline"
              >
                Forgot Password?
              </Link>

            </div>

            <div className="w-full min-h-[48px] flex items-center bg-[#222226] border border-transparent rounded-[5px] overflow-hidden transition-all duration-250 focus-within:border-[#ff5548] focus-within:shadow-[0_0_0_2px_rgba(255,85,72,0.10)]">

              <LockKeyhole className="text-[#c3c1ca] shrink-0 mx-[13px]" size={19} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                disabled={isLocked}
                required
                className="w-full h-[48px] px-[10px] border-none outline-none bg-transparent text-[#f1f0f3] font-['DM_Sans',sans-serif] text-[14px] placeholder:text-[#77767f] disabled:opacity-50"
              />

              <button
                type="button"
                className="min-w-[45px] h-[48px] border-none bg-transparent text-[#c3c1ca] flex items-center justify-center cursor-pointer hover:text-[#ff5548]"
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

          <div className="flex items-center gap-[10px] mt-[22px] mb-[25px]">

            <input
              type="checkbox"
              id="remember"
              className="w-[16px] h-[16px] accent-[#ff5548] cursor-pointer"
            />

            <label
              htmlFor="remember"
              className="text-[#c1bec7] text-[13px] cursor-pointer"
            >
              Remember me
            </label>

          </div>

          {/* Lockout Countdown */}

          {isLocked && (
            <div className="p-[12px] rounded-[5px] mb-[14px] text-[13px] text-[#ffd6a3] bg-[#362619] border border-[#6e4726]">
              Too many failed login attempts. Authentication is disabled for{" "}
              <strong className="font-bold text-[#ffffff]">
                {formatLockoutCountdown(lockSeconds)}
              </strong>
              .
            </div>
          )}

          {/* Error Message */}

          {error && !isLocked && (
            <p className="p-[11px] rounded-[5px] mb-[14px] text-[13px] text-[#ffaaa3] bg-[#382020] border border-[#63332e]">
              {error}
            </p>
          )}

          {/* Success Message */}

          {success && (
            <p className="p-[11px] rounded-[5px] mb-[14px] text-[13px] text-[#a8e5b8] bg-[#1c3326] border border-[#315d3e]">
              {success}
            </p>
          )}

          {/* Login Button */}

          <button
            type="submit"
            className="w-full min-h-[55px] border-none rounded-[5px] bg-[#ff5548] text-[#160e0d] font-['DM_Sans',sans-serif] text-[17px] font-bold flex items-center justify-center gap-[12px] cursor-pointer transition-all duration-250 ease-in-out shadow-[0_8px_20px_rgba(255,85,72,0.12)] hover:not-disabled:bg-[#ff6a5f] hover:not-disabled:-translate-y-[2px] hover:not-disabled:shadow-[0_10px_25px_rgba(255,85,72,0.22)] disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={loading || isLocked}
          >

            {isLocked
              ? `Locked (${formatLockoutCountdown(lockSeconds)})`
              : loading
              ? "Logging in..."
              : "Login"}

            {!loading && !isLocked && (
              <ArrowRight size={19} />
            )}

          </button>

        </form>

        {!isLocked && <GoogleAuthButton mode="signin" />}

        {/* Signup Navigation */}

        <p className="text-[#b9b7c0] text-center text-[13px] mt-[33px]">

          Don't have an account?

          <Link
            to="/signup"
            className="text-[#f0edf0] font-semibold no-underline ml-[5px] hover:text-[#ff5548]"
          >
            Create Account
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Login;
