/**
 * Safely parses a fetch Response as JSON, throwing a descriptive error if HTML or plain text is returned.
 */
export const parseJsonResponse = async (response) => {
  const rawText = await response.text();
  try {
    return rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(
      `Unexpected server response (HTTP ${response.status}). Please ensure the backend server is running the latest code.`
    );
  }
};

const decodeJwtPayload = (token) => {
  const parts = String(token || "").split(".");
  if (parts.length !== 3 || !parts[1]) return null;

  const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  return JSON.parse(atob(padded));
};

/**
 * Returns remaining milliseconds until JWT expiration, or 0 if invalid/expired.
 */
export const getTokenRemainingMs = (token) => {
  try {
    const payload = decodeJwtPayload(token);
    if (!payload) return 0;
    if (typeof payload.exp !== "number") return Infinity;
    return Math.max(0, payload.exp * 1000 - Date.now());
  } catch {
    return 0;
  }
};

/**
 * Checks whether a JWT token is missing, malformed, or past its expiration time.
 */
export const isTokenExpired = (token) => {
  if (!token) return true;
  return getTokenRemainingMs(token) <= 0;
};

export const clearCustomerSession = () => {
  localStorage.removeItem("rhythm-token");
  localStorage.removeItem("rhythm-user");
  sessionStorage.removeItem("rhythm-otp-email");
  window.dispatchEvent(new Event("profileUpdated"));
};

export const clearAdminSession = () => {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminData");
  window.dispatchEvent(new Event("adminSessionChanged"));
};

const redirectOnExpired = (role, navigate) => {
  const target = role === "admin" ? "/admin-login?expired=1" : "/login?expired=1";
  if (typeof navigate === "function") {
    navigate(target, { replace: true });
  } else {
    window.location.replace(target);
  }
};

/**
 * Sends a fetch request with Bearer authentication and handles missing/expired/unauthorized sessions.
 */
export const authorizedFetch = async (
  url,
  options = {},
  role = "user",
  navigate = null
) => {
  const tokenKey = role === "admin" ? "adminToken" : "rhythm-token";
  const token = localStorage.getItem(tokenKey);

  if (!token || isTokenExpired(token)) {
    if (role === "admin") clearAdminSession();
    else clearCustomerSession();
    redirectOnExpired(role, navigate);
    return null;
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401 || (role === "admin" && response.status === 403)) {
    if (role === "admin") clearAdminSession();
    else clearCustomerSession();
    redirectOnExpired(role, navigate);
    return null;
  }

  return response;
};

/**
 * Downloads an authenticated PDF endpoint and triggers a browser file download.
 */
export const downloadPdfBlob = async (
  url,
  filename,
  role = "user",
  navigate = null
) => {
  const response = await authorizedFetch(url, { method: "GET" }, role, navigate);
  if (!response) return;

  if (!response.ok) {
    const data = await parseJsonResponse(response);
    throw new Error(data.message || "Failed to download PDF invoice");
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

export const saveLoginLockout = (scope, lockUntil, retryAfterSeconds = 120) => {
  const parsedUntil = lockUntil ? new Date(lockUntil).getTime() : 0;
  const unlockAt =
    Number.isFinite(parsedUntil) && parsedUntil > Date.now()
      ? parsedUntil
      : Date.now() + Math.max(1, Number(retryAfterSeconds || 120)) * 1000;

  sessionStorage.setItem(`rhythm-lockout-${scope}`, String(unlockAt));
  return Math.max(1, Math.ceil((unlockAt - Date.now()) / 1000));
};

export const getLoginLockoutRemainingSeconds = (scope) => {
  const raw = sessionStorage.getItem(`rhythm-lockout-${scope}`);
  const unlockAt = Number(raw || 0);
  if (!Number.isFinite(unlockAt) || unlockAt <= Date.now()) {
    if (raw) sessionStorage.removeItem(`rhythm-lockout-${scope}`);
    return 0;
  }
  return Math.ceil((unlockAt - Date.now()) / 1000);
};

export const clearLoginLockout = (scope) => {
  sessionStorage.removeItem(`rhythm-lockout-${scope}`);
};

export const formatLockoutCountdown = (totalSeconds) => {
  const clamped = Math.max(0, Math.floor(Number(totalSeconds || 0)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};
