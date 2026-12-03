
import React from "react";
import { Navigate } from "react-router-dom";

const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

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
