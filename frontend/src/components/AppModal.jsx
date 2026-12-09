import React, { useEffect } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  HelpCircle,
  X,
} from "lucide-react";
import { useModal } from "../context/modalContext";

function AppModal() {
  const { modal, closeModal } = useModal();

  useEffect(() => {
    if (!modal) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modal, closeModal]);

  if (!modal) return null;

  const isConfirm = modal.mode === "confirm";
  const isSuccess = modal.type === "success";
  const isError = modal.type === "error";

  return (
    <div
      className="fixed inset-0 z-[2100] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-[20px]"
      onClick={() => closeModal(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[430px] bg-[#16161a] border border-[#2f2f36] rounded-[16px] p-[24px] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-[14px] mb-[14px]">
          <div className="flex items-center gap-[12px]">
            <div
              className={`w-[42px] h-[42px] shrink-0 rounded-[12px] flex items-center justify-center ${
                isError
                  ? "bg-[rgba(255,81,69,0.14)] text-[#ff6b6b]"
                  : isSuccess
                  ? "bg-[rgba(74,222,128,0.14)] text-[#4ade80]"
                  : "bg-[rgba(121,186,255,0.14)] text-[#79baff]"
              }`}
            >
              {isConfirm ? (
                <HelpCircle size={22} />
              ) : isError ? (
                <AlertCircle size={22} />
              ) : isSuccess ? (
                <CheckCircle2 size={22} />
              ) : (
                <Info size={22} />
              )}
            </div>

            <h3 className="m-0 text-[18px] font-bold text-white">
              {modal.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => closeModal(false)}
            aria-label="Close modal"
            className="w-[34px] h-[34px] flex items-center justify-center bg-[#222228] border border-[#34343c] rounded-[9px] text-[#bbb] cursor-pointer hover:text-white hover:border-[#ff5145]"
          >
            <X size={16} />
          </button>
        </div>

        <p className="m-0 mb-[22px] text-[14px] text-[#c8c8d0] leading-[1.6]">
          {modal.message}
        </p>

        <div className="flex gap-[10px] justify-end">
          {isConfirm && (
            <button
              type="button"
              onClick={() => closeModal(false)}
              className="flex-1 py-[11px] px-[16px] bg-[#212126] border border-[#34343c] rounded-[9px] text-[#ddd] text-[13px] font-semibold cursor-pointer hover:border-[#666]"
            >
              {modal.cancelText || "Cancel"}
            </button>
          )}

          <button
            type="button"
            onClick={() => closeModal(true)}
            className={`${
              isConfirm ? "flex-1" : "min-w-[110px]"
            } py-[11px] px-[18px] bg-[#ff5145] border-0 rounded-[9px] text-white text-[13px] font-bold cursor-pointer hover:bg-[#e83d32]`}
          >
            {modal.confirmText || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AppModal;
