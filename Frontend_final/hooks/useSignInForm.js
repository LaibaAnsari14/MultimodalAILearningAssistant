"use client";

import { useState } from "react";
import authService from "@/services/authService";
import { validateSignIn } from "@/lib/validators";

const INITIAL_VALUES = { email: "", password: "" };

/**
 * Sign-in form state: values, field errors, submit status.
 * The screen stays purely presentational; auth logic lives in authService.
 *
 * @param {{ onSuccess?: (user: object) => void }} options
 */
export default function useSignInForm({ onSuccess } = {}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => {
      const { value } = e.target;
      setValues((prev) => ({ ...prev, [name]: value }));
      if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
      if (formError) setFormError("");
    },
    error: errors[name],
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const fieldErrors = validateSignIn(values);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await authService.signIn({ email: values.email.trim(), password: values.password });
      onSuccess?.(user); // keep `submitting` true while navigating away
    } catch (err) {
      setFormError(err.message || "Sign in failed. Please try again.");
      setSubmitting(false);
    }
  };

  return { bind, handleSubmit, submitting, formError };
}
