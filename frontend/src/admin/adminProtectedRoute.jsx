import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import {
  clearAdminSession,
  getTokenRemainingMs,
  isTokenExpired,
} from "../context/apiHelper";

const hasValidAdminSession = () => {
  const token = localStorage.getItem("adminToken");
  if (!token || isTokenExpired(token)) return false;

  try {
    const adminData = JSON.parse(localStorage.getItem("adminData") || "null");
    return adminData?.role?.toLowerCase() === "admin";
  } catch {
    return false;
  }
};

function AdminProtectedRoute() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(hasValidAdminSession);

  useEffect(() => {
    const syncSession = () => {
      const valid = hasValidAdminSession();
      if (!valid) {
        clearAdminSession();
        setAuthorized(false);
        navigate("/admin-login?expired=1", { replace: true });
      } else {
        setAuthorized(true);
      }
    };

    const token = localStorage.getItem("adminToken");
    const remainingMs = token ? getTokenRemainingMs(token) : 0;

    let expiryTimer = null;
    if (remainingMs > 0 && Number.isFinite(remainingMs)) {
      expiryTimer = setTimeout(
        syncSession,
        Math.min(remainingMs, 2147483647)
      );
    }

    window.addEventListener("storage", syncSession);
    window.addEventListener("adminSessionChanged", syncSession);

    return () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("adminSessionChanged", syncSession);
    };
  }, [navigate]);

  if (!authorized || !hasValidAdminSession()) {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    return <Navigate to="/admin-login" replace />;
  }

  return <Outlet />;
}

export default AdminProtectedRoute;
