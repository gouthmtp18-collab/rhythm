
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Music2, Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";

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
    <div className="min-h-screen w-full flex items-center justify-center px-4 py-10 bg-[radial-gradient(ellipse_at_top,rgba(255,81,69,0.14),transparent_55%),#0b0b0d] text-zinc-100">
      <div className="w-full max-w-[430px] rounded-2xl border border-[#2d2d34] bg-[#16161a] p-7 sm:p-9 shadow-2xl text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5145] text-white shadow-lg shadow-[#ff5145]/20">
          <Music2 size={28} />
        </div>

        <h1 className="text-2xl font-extrabold tracking-[2px] text-white">
          RHYTHM
        </h1>
        <p className="mt-1 mb-6 text-[10px] font-semibold tracking-[2px] text-zinc-400">
          YOUR SOUND. YOUR STYLE.
        </p>

        <h2 className="text-xl font-bold text-white">Admin Login</h2>
        <p className="mt-1 mb-7 text-sm text-zinc-400">
          Sign in to manage your store
        </p>

        <form onSubmit={handleLogin} className="space-y-4 text-left">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Email Address
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#33333b] bg-[#101014] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <Mail size={18} className="shrink-0" />

              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-full w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#33333b] bg-[#101014] px-3.5 text-zinc-400 transition focus-within:border-[#ff5145]">
              <LockKeyhole size={18} className="shrink-0" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          {error && (
            <p className="rounded-lg border border-[#ff5145]/30 bg-[#ff5145]/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#ff7770]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex h-12 w-full items-center justify-center rounded-lg bg-[#ff5145] text-sm font-bold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Signing in..." : "Login as Admin"}
          </button>
        </form>

        <p className="mt-6 text-xs text-zinc-500">
          Authorized administrators only
        </p>
      </div>
    </div>
  );
}

export default AdminLogin;
