
import React from "react";
import { Navigate } from "react-router-dom";
import { isTokenExpired } from "../context/apiHelper";

function GuestRoute({ children }) {
  const token = localStorage.getItem("rhythm-token");

  if (token && !isTokenExpired(token)) {
    return <Navigate to="/home" replace />;
  }

  if (token) {
    localStorage.removeItem("rhythm-token");
    localStorage.removeItem("rhythm-user");
  }

  return children;
}

export default GuestRoute;
