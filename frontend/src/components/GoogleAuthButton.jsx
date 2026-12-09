import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api/auth";

const loadGoogleScript = () =>
  new Promise((resolve) => {
    if (window.google?.accounts?.id) {
      resolve(true);
      return;
    }

    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", () =>
        resolve(Boolean(window.google?.accounts?.id))
      );
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

function GoogleAuthButton({ mode = "signin" }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const buttonRef = useRef(null);

  const [clientId, setClientId] = useState(
    () => import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
  );
  const [gsiReady, setGsiReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleGoogleCredential = useCallback(
    async (credentialResponse) => {
      const credential = credentialResponse?.credential;
      if (!credential) {
        const msg = "Google sign-in did not return a valid credential.";
        setLocalError(msg);
        showToast({ type: "error", title: "Google Sign-In Failed", message: msg });
        return;
      }

      try {
        setSubmitting(true);
        setLocalError("");

        const response = await fetch(`${API_URL}/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential }),
        });

        const data = await parseJsonResponse(response);
        if (!response.ok || !data.success || !data.token) {
          throw new Error(data.message || "Google authentication failed");
        }

        localStorage.setItem("rhythm-token", data.token);
        if (data.user) {
          localStorage.setItem("rhythm-user", JSON.stringify(data.user));
        }
        sessionStorage.removeItem("rhythm-otp-email");
        window.dispatchEvent(new Event("profileUpdated"));

        showToast({
          type: "success",
          title: "Welcome to RHYTHM",
          message: `Signed in as ${data.user?.name || data.user?.email}`,
        });
        navigate("/home", { replace: true });
      } catch (err) {
        const msg = err.message || "Unable to complete Google sign-in";
        setLocalError(msg);
        showToast({
          type: "error",
          title: "Google Sign-In Failed",
          message: msg,
        });
      } finally {
        setSubmitting(false);
      }
    },
    [navigate, showToast]
  );

  useEffect(() => {
    if (clientId) return;

    let cancelled = false;
    fetch(`${API_URL}/google/config`)
      .then((res) => parseJsonResponse(res))
      .then((data) => {
        if (!cancelled && data.configured && data.clientId) {
          setClientId(data.clientId);
        }
      })
      .catch(() => {
        // Fallback button handles unconfigured state cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;
    loadGoogleScript().then((loaded) => {
      if (cancelled || !loaded || !buttonRef.current || !window.google?.accounts?.id) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredential,
      });

      buttonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "rectangular",
        text: mode === "signup" ? "signup_with" : "continue_with",
        width: Math.min(buttonRef.current.offsetWidth || 380, 400),
      });
      setGsiReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [clientId, handleGoogleCredential, mode]);

  const handleFallbackClick = () => {
    const msg =
      "Google OAuth Client ID is not configured yet. Add GOOGLE_CLIENT_ID to backend/.env (or VITE_GOOGLE_CLIENT_ID to frontend/.env) to enable Google Sign-In.";
    setLocalError(msg);
    showToast({
      type: "error",
      title: "Google Auth Setup Required",
      message: msg,
    });
  };

  return (
    <div className="mt-[20px]">
      <div className="flex items-center gap-[12px] mb-[18px]">
        <div className="h-[1px] flex-1 bg-[#2f2f36]" />
        <span className="text-[11px] font-semibold tracking-[1.5px] text-[#888894]">
          OR
        </span>
        <div className="h-[1px] flex-1 bg-[#2f2f36]" />
      </div>

      {clientId ? (
        <div className="flex flex-col items-center">
          <div
            ref={buttonRef}
            className="w-full flex justify-center min-h-[44px]"
          />
          {(!gsiReady || submitting) && (
            <p className="mt-[8px] mb-0 text-[12px] text-[#9b9ba6]">
              {submitting ? "Signing in with Google..." : "Loading Google Sign-In..."}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleFallbackClick}
          className="w-full min-h-[48px] flex items-center justify-center gap-[11px] bg-[#141418] border border-[#34343c] rounded-[6px] text-[#eeeef2] text-[14px] font-semibold cursor-pointer transition-all duration-200 hover:border-[#ff5548] hover:bg-[#1a1a20]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
            />
            <path
              fill="#34A853"
              d="M3.2 7.3l3.2 2.3C7.3 7.4 9.5 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 8.1 2 4.7 4.2 3.2 7.3z"
            />
            <path
              fill="#FBBC05"
              d="M12 22c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4l-3.2 2.5C4.8 19.8 8.1 22 12 22z"
            />
            <path
              fill="#4285F4"
              d="M21.6 12.2c0-.7-.1-1.2-.2-2H12v3.9h5.4c-.3 1.4-1.1 2.5-2.1 3.2l2.9 2.4c1.7-1.6 3.4-4 3.4-7.5z"
            />
          </svg>
          {mode === "signup" ? "Sign up with Google" : "Continue with Google"}
        </button>
      )}

      {localError && (
        <p className="mt-[12px] mb-0 p-[11px] rounded-[6px] text-[12px] text-[#ffaaa3] bg-[#382020] border border-[#63332e] text-left leading-[1.5]">
          {localError}
        </p>
      )}
    </div>
  );
}

export default GoogleAuthButton;
