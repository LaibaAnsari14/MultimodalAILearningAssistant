/**
 * Avatar Service — change or remove the signed-in user's profile photo
 * (students, teachers and admins). The backend crops it to a square and serves
 * it at a relative URL ("/avatars/…"); <Avatar> resolves it against the API.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
/** Fired on window after a change so other parts of the page (side menu) can refresh. */
export const AVATAR_CHANGED_EVENT = "curio:avatar-changed";

function ensureApi() {
  if (USE_MOCK_API) throw new Error("Profile photos need the backend (set NEXT_PUBLIC_USE_MOCK_API=false).");
}

function announce(url) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(AVATAR_CHANGED_EVENT, { detail: url }));
  return url;
}

export const avatarService = {
  /** @param {File} file @returns {Promise<string>} the new avatar URL */
  async upload(file) {
    ensureApi();
    if (!AVATAR_TYPES.includes(file.type)) throw new Error("Use a JPG, PNG or WebP photo.");
    if (file.size > AVATAR_MAX_BYTES) throw new Error("The photo must be 5 MB or smaller.");
    const form = new FormData();
    form.append("file", file);
    const raw = await ApiService.uploadFile(ENDPOINTS.avatar, form);
    return announce(raw.avatar_url);
  },

  /** @returns {Promise<null>} */
  async remove() {
    ensureApi();
    await ApiService.delete(ENDPOINTS.avatar);
    return announce(null);
  },
};

export default avatarService;
