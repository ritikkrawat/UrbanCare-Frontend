const BASE = `${process.env.REACT_APP_API_URL}/api/admin`;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const session = {
  token: () => sessionStorage.getItem("adminToken"),
  name: () => sessionStorage.getItem("adminName") || "Administrator",
  email: () => sessionStorage.getItem("adminEmail") || "",
  save({ token, admin }) {
    sessionStorage.setItem("adminToken", token);
    sessionStorage.setItem("adminName", admin?.name || "Administrator");
    if (admin?.email) sessionStorage.setItem("adminEmail", admin.email);
  },
  clear() {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminName");
    sessionStorage.removeItem("adminEmail");
  },
};

/**
 * Call the admin API. Adds the admin token, sends/reads JSON, and throws an ApiError
 * with the server's message when the response is not OK. A 401 (missing or expired
 * token) ends the session and goes back to the login page.
 */
export async function api(path, { method = "GET", body, signal } = {}) {
  const token = session.token();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // Empty or non-JSON body.
  }

  if (res.status === 401 && path !== "/login") {
    session.clear();
    window.location.assign("/admin/login");
    throw new ApiError("Your session has ended. Sign in again.", 401);
  }
  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status);
  }
  return data;
}
