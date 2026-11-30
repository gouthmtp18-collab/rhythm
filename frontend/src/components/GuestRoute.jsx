
import React from "react";
import { Navigate } from "react-router-dom";

function GuestRoute({ children }) {
  const token = localStorage.getItem("rhythm-token");

  if (token) {
    return <Navigate to="/home" replace />;
  }

  return children;
}

export default GuestRoute;
