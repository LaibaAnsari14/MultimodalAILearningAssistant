/**
 * Centralized HTTP client for the FastAPI backend.
 * Base URL comes from config/api.js; auth token from sessionStore.
 *
 * A 401 (expired/invalid session) clears the session and sends the user to sign-in.
 */

import { API_BASE_URL } from "@/config/api";
import sessionStore from "./sessionStore";

const SIGN_IN_PATH = "/sign-in";

function authHeaders() {
  const token = sessionStore.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function handleUnauthorized(endpoint) {
  // The login call itself returns 401 for a wrong password — don't redirect then.
  if (endpoint.startsWith("/auth/")) return;
  sessionStore.clear();
  if (typeof window !== "undefined" && window.location.pathname !== SIGN_IN_PATH) {
    window.location.assign(SIGN_IN_PATH);
  }
}

async function parseError(response, fallback) {
  const data = await response.json().catch(() => ({}));
  const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(" ") : data.detail;
  return new Error(detail || `${fallback} (status ${response.status})`);
}

async function parseBody(response) {
  if (response.status === 204) return {};
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

async function send(endpoint, init, fallback) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, init);
  } catch {
    throw new Error("Can’t reach the CurioCortex server. Make sure the backend is running.");
  }
  if (response.status === 401) handleUnauthorized(endpoint);
  if (!response.ok) throw await parseError(response, fallback);
  return parseBody(response);
}

export class ApiService {
  /**
   * JSON request helper.
   * @param {string} endpoint - API route (e.g. "/students/me")
   * @param {RequestInit} options
   */
  static request(endpoint, options = {}) {
    return send(
      endpoint,
      {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...authHeaders(),
          ...options.headers,
        },
      },
      "Request failed"
    );
  }

  static get(endpoint, headers = {}) {
    return this.request(endpoint, { method: "GET", headers });
  }

  static post(endpoint, body, headers = {}) {
    return this.request(endpoint, { method: "POST", headers, body: JSON.stringify(body ?? {}) });
  }

  static put(endpoint, body, headers = {}) {
    return this.request(endpoint, { method: "PUT", headers, body: JSON.stringify(body ?? {}) });
  }

  static patch(endpoint, body, headers = {}) {
    return this.request(endpoint, { method: "PATCH", headers, body: JSON.stringify(body ?? {}) });
  }

  static delete(endpoint, headers = {}) {
    return this.request(endpoint, { method: "DELETE", headers });
  }

  /** Multipart/form-data upload (browser sets the boundary header). */
  static uploadFile(endpoint, formData) {
    return send(endpoint, { method: "POST", headers: authHeaders(), body: formData }, "Upload failed");
  }

  /**
   * Multipart upload with progress reporting (fetch can't report upload progress).
   * @param {(fraction: number) => void} [onProgress] - 0..1
   */
  static uploadWithProgress(endpoint, formData, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE_URL}${endpoint}`);
      Object.entries(authHeaders()).forEach(([k, v]) => xhr.setRequestHeader(k, v));

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress?.(e.loaded / e.total);
      };
      xhr.onload = () => {
        let data = {};
        try {
          data = JSON.parse(xhr.responseText || "{}");
        } catch {
          /* non-JSON response */
        }
        if (xhr.status === 401) handleUnauthorized(endpoint);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error((Array.isArray(data.detail) ? data.detail[0]?.msg : data.detail) || `Upload failed (status ${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error("Network error during upload."));
      xhr.send(formData);
    });
  }

  /**
   * Absolute URL for a file the browser opens directly (<img>, <iframe>, <audio>,
   * new tab). Those can't send headers, so the session token goes in ?token=.
   */
  static fileUrl(path) {
    if (!path) return "";
    if (/^(https?:|blob:|data:)/.test(path)) return path;
    const token = sessionStore.getToken();
    const sep = path.includes("?") ? "&" : "?";
    return `${API_BASE_URL}${path}${token ? `${sep}token=${encodeURIComponent(token)}` : ""}`;
  }
}

export default ApiService;
