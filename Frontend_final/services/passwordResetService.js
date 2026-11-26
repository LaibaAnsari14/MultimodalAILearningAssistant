/**
 * Password Reset Service — request a reset link by ARID number.
 *
 * Mock mode (USE_MOCK_API) simulates the response locally; otherwise calls
 * ENDPOINTS.auth.forgotPassword. Response is normalised to camelCase so the
 * UI never depends on backend field names.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import ApiService from "./apiClient";

const MOCK_DELAY_MS = 700;
const UNIVERSITY_EMAIL_DOMAIN = "biit.edu.pk";

function maskEmail(email) {
  const [local, domain] = email.split("@");
  return `${local.charAt(0)}••••@${domain}`;
}

async function mockRequestReset(aridNumber) {
  await new Promise((res) => setTimeout(res, MOCK_DELAY_MS));
  return {
    masked_email: maskEmail(`${aridNumber.toLowerCase()}@${UNIVERSITY_EMAIL_DOMAIN}`),
    expires_in_minutes: 15,
    resend_after_seconds: 60,
  };
}

export const passwordResetService = {
  /**
   * @param {{aridNumber: string}} params
   * @returns {Promise<{maskedEmail: string, expiresInMinutes: number, resendAfterSeconds: number}>}
   * @throws {Error} with a user-facing message on failure
   */
  async requestReset({ aridNumber }) {
    const data = USE_MOCK_API
      ? await mockRequestReset(aridNumber)
      : await ApiService.post(ENDPOINTS.auth.forgotPassword, { arid_number: aridNumber });

    return {
      maskedEmail: data.masked_email,
      expiresInMinutes: data.expires_in_minutes,
      resendAfterSeconds: data.resend_after_seconds,
    };
  },
};

/** Set a new password using the token from the reset link. */
export async function resetPassword({ token, password }) {
  if (USE_MOCK_API) {
    await new Promise((res) => setTimeout(res, MOCK_DELAY_MS));
    return;
  }
  await ApiService.post(ENDPOINTS.auth.resetPassword, { token, password });
}

export default passwordResetService;
