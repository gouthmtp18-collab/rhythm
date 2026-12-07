
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { isTokenExpired } from "../context/apiHelper";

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
