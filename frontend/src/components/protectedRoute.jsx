
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
  const token = localStorage.getItem("rhythm-token");

  console.log("ProtectedRoute is running");
  console.log("Token:", token);

  if (!token) {
    console.log("No token found - redirecting to login");

    return <Navigate to="/login" replace />;
  }

  console.log("Token found - allowing access");

  return <Outlet />;
}

export default ProtectedRoute;
