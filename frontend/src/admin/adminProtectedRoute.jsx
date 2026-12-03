
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function AdminProtectedRoute() {
  const token =
    localStorage.getItem("adminToken") ||
    localStorage.getItem("rhythm-token");

  let adminData = null;

  try {
    adminData = JSON.parse(
      localStorage.getItem("adminData") || "null"
    );
  } catch (error) {
    console.error("Admin data parsing error:", error);
    adminData = null;
  }

  // Check admin authentication
  if (!token || adminData?.role?.toLowerCase() !== "admin") {
    return <Navigate to="/admin-login" replace />;
  }

  return <Outlet />;
}

export default AdminProtectedRoute;
