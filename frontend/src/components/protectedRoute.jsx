
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
  const token = localStorage.getItem("rhythm-token");

  // If token is missing, redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Token exists; allow the route to render
  return <Outlet />;
}

export default ProtectedRoute;
