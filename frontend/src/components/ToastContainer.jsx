import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToast } from "../context/toastContext";

function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-[22px] right-[22px] max-[550px]:right-[14px] max-[550px]:left-[14px] z-[2500] flex flex-col gap-[10px] w-[360px] max-[550px]:w-auto pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === "success";
        const isError = toast.type === "error";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-[12px] p-[14px] rounded-[12px] bg-[#16161b] border shadow-[0_14px_35px_rgba(0,0,0,0.55)] backdrop-blur-[4px] text-white transition-all duration-200 ${
              isSuccess
                ? "border-[#2a5c3f]"
                : isError
                ? "border-[#6b2d30]"
                : "border-[#343440]"
            }`}
          >
            <div
              className={`w-[34px] h-[34px] shrink-0 rounded-[9px] flex items-center justify-center ${
                isSuccess
                  ? "bg-[rgba(74,222,128,0.14)] text-[#4ade80]"
                  : isError
                  ? "bg-[rgba(255,81,69,0.14)] text-[#ff6b6b]"
                  : "bg-[rgba(121,186,255,0.14)] text-[#79baff]"
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 size={18} />
              ) : isError ? (
                <AlertCircle size={18} />
              ) : (
                <Info size={18} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              {toast.title && (
                <p className="m-0 text-[13px] font-bold text-white leading-[1.3]">
                  {toast.title}
                </p>
              )}
              {toast.message && toast.message !== toast.title && (
                <p className="m-0 mt-[3px] text-[12px] text-[#c4c4cd] leading-[1.45] break-words">
                  {toast.message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="w-[26px] h-[26px] shrink-0 flex items-center justify-center bg-transparent border-0 rounded-[6px] text-[#888] hover:text-white hover:bg-[#24242b] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastContainer;
