/**
 * Client-side session persistence (token + user profile).
 * Every read/write of auth state goes through here, so switching to
 * cookies or another store later is a one-file change.
 */

const TOKEN_KEY = "auth_token";
const USER_KEY = "user_profile";

const isBrowser = () => typeof window !== "undefined";

export const sessionStore = {
  getToken() {
    return isBrowser() ? localStorage.getItem(TOKEN_KEY) : null;
  },

  getUser() {
    if (!isBrowser()) return null;
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },

  save({ token, user }) {
    if (!isBrowser()) return;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    if (!isBrowser()) return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  isAuthenticated() {
    return Boolean(this.getToken() && this.getUser());
  },
};

export default sessionStore;
