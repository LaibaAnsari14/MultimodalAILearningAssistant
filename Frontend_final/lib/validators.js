/**
 * Form validation rules. Each validator returns an errors object keyed by
 * field name (empty object = valid). Messages are user-facing.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** e.g. 2023-ARID-1259 */
const ARID_PATTERN = /^\d{4}-ARID-\d{3,5}$/i;

export function validateAridNumber({ aridNumber }) {
  const errors = {};
  const value = aridNumber.trim();

  if (!value) errors.aridNumber = "Enter your ARID number.";
  else if (!ARID_PATTERN.test(value)) errors.aridNumber = "Use the format 2023-ARID-1259.";

  return errors;
}

export function validateSignIn({ email, password }) {
  const errors = {};

  // Email (students and teachers) or an ARID number (2023-ARID-1259).
  const value = email.trim();
  if (!value) errors.email = "Enter your ARID email.";
  else if (!EMAIL_PATTERN.test(value) && !ARID_PATTERN.test(value)) errors.email = "Enter a valid email or ARID number.";

  if (!password) errors.password = "Enter your password.";

  return errors;
}
