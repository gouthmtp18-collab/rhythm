import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import {
  clearCustomerSession,
  getTokenRemainingMs,
  isTokenExpired,
} from "../context/apiHelper";

const hasValidCustomerSession = () => {
  const token = localStorage.getItem("rhythm-token");
  return Boolean(token && !isTokenExpired(token));
};

function ProtectedRoute() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(hasValidCustomerSession);

  useEffect(() => {
    const syncSession = () => {
      const valid = hasValidCustomerSession();
      if (!valid) {
        clearCustomerSession();
        setAuthorized(false);
        navigate("/login?expired=1", { replace: true });
      } else {
        setAuthorized(true);
      }
    };

    const token = localStorage.getItem("rhythm-token");
    const remainingMs = token ? getTokenRemainingMs(token) : 0;

    let expiryTimer = null;
    if (remainingMs > 0 && Number.isFinite(remainingMs)) {
      expiryTimer = setTimeout(
        syncSession,
        Math.min(remainingMs, 2147483647)
      );
    }

    window.addEventListener("storage", syncSession);
    window.addEventListener("profileUpdated", syncSession);

    return () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("profileUpdated", syncSession);
    };
  }, [navigate]);

  if (!authorized || !hasValidCustomerSession()) {
    localStorage.removeItem("rhythm-token");
    localStorage.removeItem("rhythm-user");
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
