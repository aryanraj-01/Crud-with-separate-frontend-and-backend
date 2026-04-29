/**
 * Extracts a clean, human-readable error message from any Axios error.
 * Fixes the [object Object] problem when backend returns JSON error bodies.
 */
export function parseError(err, fallback = "Something went wrong. Please try again.") {
  if (!err) return fallback;

  const data = err?.response?.data;

  // Plain string
  if (typeof data === "string" && data.trim().length > 0)
    return data.trim();

  // ASP.NET validation error format: { errors: { field: ["msg"] } }
  if (data?.errors) {
    const messages = Object.values(data.errors).flat();
    if (messages.length > 0) return messages.join(" ");
  }

  // ASP.NET problem details: { title: "...", detail: "..." }
  if (data?.detail) return data.detail;
  if (data?.title)  return data.title;

  // Generic message field
  if (data?.message) return data.message;

  // Network error (no response at all — backend down, CORS, etc.)
  if (err.code === "ERR_NETWORK" || !err.response)
    return "Cannot reach the server. Make sure the backend is running.";

  // HTTP status fallbacks
  const status = err?.response?.status;
  if (status === 400) return "Invalid request. Please check your inputs.";
  if (status === 401) return "You are not authorised.";
  if (status === 403) return "Access denied.";
  if (status === 404) return "Resource not found.";
  if (status === 409) return typeof data === "string" ? data : "A conflict occurred.";
  if (status >= 500)  return "Server error. Please try again later.";

  return fallback;
}