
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

function ProtectedRoute() {
  const token = localStorage.getItem("rhythm-token");

  // If token is missing or expired, redirect to login
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem("rhythm-token");
    localStorage.removeItem("rhythm-user");
    return <Navigate to="/login" replace />;
  }

  // Token exists and is valid; allow the route to render
  return <Outlet />;
}

export default ProtectedRoute;
