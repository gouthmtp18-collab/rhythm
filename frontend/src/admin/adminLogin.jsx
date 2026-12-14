
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Music2, Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";
import {
  clearLoginLockout,
  formatLockoutCountdown,
  getLoginLockoutRemainingSeconds,
  parseJsonResponse,
  saveLoginLockout,
} from "../context/apiHelper";
import { useToast } from "../context/toastContext";

function AdminLogin() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() =>
    sessionExpired ? "Admin session expired. Please sign in again." : ""
  );
  const [loading, setLoading] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() =>
    getLoginLockoutRemainingSeconds("admin")
  );
  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (lockSeconds <= 0) return;

    const timer = setInterval(() => {
      const remaining = getLoginLockoutRemainingSeconds("admin");
      setLockSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        setError("");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lockSeconds]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (isLocked) return;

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

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        if (response.status === 429 || data.locked) {
          const remaining = saveLoginLockout(
            "admin",
            data.lockUntil,
            data.retryAfterSeconds
          );
          setLockSeconds(remaining);
        }
        setError(data.message || "Invalid admin credentials");
        showToast({
          type: "error",
          title:
            response.status === 429 || data.locked
              ? "Admin Login Locked"
              : "Admin Login Failed",
          message: data.message || "Invalid admin credentials",
        });
        return;
      }

      if (data.admin?.role !== "admin") {
        setError("Only administrators can access this page");
        showToast({
          type: "error",
          title: "Access Denied",
          message: "Only administrators can access this page",
        });
        return;
      }

      clearLoginLockout("admin");
      localStorage.setItem("adminToken", data.token);
      localStorage.setItem(
        "adminData",
        JSON.stringify(data.admin)
      );

      showToast({
        type: "success",
        title: "Admin Signed In",
        message: `Welcome back, ${data.admin?.name || "Admin"}!`,
      });
      navigate("/admin/dashboard");
    } catch (error) {
      console.error("Admin login error:", error);
      setError("Cannot connect to backend. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center p-[25px] box-border bg-[radial-gradient(circle_at_top,#25100f_0%,#0d0d0f_45%,#050505_100%)] text-[#ffffff]">
      <div className="w-full max-w-[420px] p-[40px] max-[480px]:py-[30px] max-[480px]:px-[22px] box-border bg-[#18181c] border border-[#303035] rounded-[18px] text-center shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <div className="w-[52px] h-[52px] mx-auto mb-[15px] flex justify-center items-center bg-[#ff5145] rounded-[12px]">
          <Music2 size={28} />
        </div>

        <h1 className="m-0 text-[25px] tracking-[3px] font-bold">RHYTHM</h1>
        <p className="mt-[8px] mb-[35px] text-[#888] text-[10px] tracking-[2px]">
          YOUR SOUND. YOUR STYLE.
        </p>

        <h2 className="m-0 mb-[10px] text-[26px] font-bold">Admin Login</h2>
        <p className="mb-[30px] text-[#999] text-[14px]">
          Sign in to manage your store
        </p>

        <form onSubmit={handleLogin}>
          <div className="mb-[22px] text-left">
            <label className="block mb-[9px] text-[#d5d5d5] text-[14px]">
              Email Address
            </label>

            <div className="flex items-center gap-[12px] px-[14px] bg-[#101013] border border-[#343439] rounded-[8px] text-[#888] focus-within:border-[#ff5145]">
              <Mail size={18} />

              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLocked}
                required
                className="w-full min-w-0 py-[14px] px-0 bg-transparent border-none outline-none text-white text-[14px] placeholder:text-[#666] disabled:opacity-50"
              />
            </div>
          </div>

          <div className="mb-[22px] text-left">
            <label className="block mb-[9px] text-[#d5d5d5] text-[14px]">
              Password
            </label>

            <div className="flex items-center gap-[12px] px-[14px] bg-[#101013] border border-[#343439] rounded-[8px] text-[#888] focus-within:border-[#ff5145]">
              <LockKeyhole size={18} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLocked}
                required
                className="w-full min-w-0 py-[14px] px-0 bg-transparent border-none outline-none text-white text-[14px] placeholder:text-[#666] disabled:opacity-50"
              />

              <button
                type="button"
                className="flex items-center justify-center p-[5px] bg-transparent border-none text-[#888] cursor-pointer"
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

          {isLocked && (
            <div className="mb-[15px] p-[12px] rounded-[8px] text-[13px] text-[#ffd6a3] bg-[#362619] border border-[#6e4726] text-left">
              Too many failed login attempts. Authentication is locked for{" "}
              <strong className="font-bold text-white">
                {formatLockoutCountdown(lockSeconds)}
              </strong>
              .
            </div>
          )}

          {error && !isLocked && (
            <p className="m-0 mb-[15px] text-[#ff6b6b] text-[13px] text-left">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full mt-[10px] p-[15px] bg-[#ff5145] border-none rounded-[8px] text-white text-[15px] font-semibold cursor-pointer transition-colors duration-200 hover:not-disabled:bg-[#e94439] disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={loading || isLocked}
          >
            {isLocked
              ? `Locked (${formatLockoutCountdown(lockSeconds)})`
              : loading
              ? "Signing in..."
              : "Login as Admin"}
          </button>
        </form>

        <p className="mt-[28px] text-[#777] text-[12px]">
          Authorized administrators only
        </p>
      </div>
    </div>
  );
}

export default AdminLogin;
