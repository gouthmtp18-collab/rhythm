
import { X, ShieldCheck } from "lucide-react";

function OtpModal({
  email,
  otp,
  setOtp,
  onClose,
  onVerify,
  loading,
  error
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">

      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-[#211820] border border-red-500/40 rounded-2xl p-7 shadow-2xl shadow-red-500/10">

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 text-gray-400 hover:text-white transition"
        >
          <X size={24} />
        </button>

        {/* Verification Icon */}
        <div className="flex justify-center mb-6">
          <div className="p-5 rounded-full bg-red-500/10">
            <ShieldCheck
              size={38}
              className="text-red-500"
            />
          </div>
        </div>

        {/* Heading */}
        <h2 className="text-2xl font-bold text-center text-white">
          Verify Your Email
        </h2>

        <p className="text-gray-400 text-center mt-3">
          Enter the 6-digit OTP sent to
        </p>

        <p className="text-red-400 text-center mt-2 break-all">
          {email}
        </p>

        {/* OTP Input */}
        <input
          type="text"
          maxLength={6}
          inputMode="numeric"
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) =>
            setOtp(e.target.value.replace(/\D/g, ""))
          }
          className="w-full mt-7 bg-[#080808] border border-red-500/70 focus:border-red-400 rounded-xl p-4 text-center text-2xl tracking-[12px] outline-none text-white placeholder-gray-500"
        />

        {/* Error Message */}
        {error && (
          <p className="text-red-400 text-sm mt-3 text-center">
            {error}
          </p>
        )}

        {/* Verify Button */}
        <button
          type="button"
          onClick={onVerify}
          disabled={loading}
          className="w-full mt-6 bg-[#ED0000] hover:bg-[#CC0000] disabled:opacity-50 py-3.5 rounded-xl font-semibold text-white transition duration-300"
        >
          {loading
            ? "Verifying..."
            : "Verify & Create Account"}
        </button>

        {/* Footer */}
        <p className="text-center text-gray-500 text-xs mt-5">
          Please check your email for the verification code.
        </p>

      </div>
    </div>
  );
}

export default OtpModal;
