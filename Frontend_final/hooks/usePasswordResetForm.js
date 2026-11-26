"use client";

import { useState } from "react";
import passwordResetService from "@/services/passwordResetService";
import { validateAridNumber } from "@/lib/validators";
import useCountdown from "./useCountdown";

/**
 * Forgot-password form state: ARID number input, submit status,
 * the "link sent" result, and the resend cooldown.
 */
export default function usePasswordResetForm() {
  const [aridNumber, setAridNumber] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { maskedEmail, expiresInMinutes, aridNumber }
  const cooldown = useCountdown();

  const bind = () => ({
    name: "aridNumber",
    value: aridNumber,
    onChange: (e) => {
      setAridNumber(e.target.value.toUpperCase());
      if (error) setError("");
      if (formError) setFormError("");
    },
    error,
  });

  const send = async () => {
    if (submitting) return;

    const fieldErrors = validateAridNumber({ aridNumber });
    if (fieldErrors.aridNumber) {
      setError(fieldErrors.aridNumber);
      return;
    }

    const normalized = aridNumber.trim();
    // Same number still cooling down: the notice already shows the timer.
    if (result?.aridNumber === normalized && cooldown.remaining > 0) return;

    setSubmitting(true);
    try {
      const data = await passwordResetService.requestReset({ aridNumber: normalized });
      setResult({ ...data, aridNumber: normalized });
      cooldown.start(data.resendAfterSeconds);
    } catch (err) {
      setFormError(err.message || "Couldn't send the reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send();
  };

  return {
    bind,
    handleSubmit,
    resend: send,
    submitting,
    formError,
    result,
    resendIn: cooldown.remaining,
    resendInFormatted: cooldown.formatted,
  };
}
