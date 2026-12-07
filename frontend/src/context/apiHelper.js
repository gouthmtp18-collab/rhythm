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

/**
 * Checks whether a JWT token is missing, malformed, or past its expiration time.
 */
export const isTokenExpired = (token) => {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3 || !parts[1]) return true;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

