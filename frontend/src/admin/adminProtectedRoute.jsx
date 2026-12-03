
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

function AdminProtectedRoute() {
  const token = localStorage.getItem("adminToken");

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
  if (
    !token ||
    isTokenExpired(token) ||
    adminData?.role?.toLowerCase() !== "admin"
  ) {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    return <Navigate to="/admin-login" replace />;
  }

  return <Outlet />;
}

export default AdminProtectedRoute;
