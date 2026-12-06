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

