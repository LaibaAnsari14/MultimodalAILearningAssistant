"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Records a voice note with the browser's MediaRecorder.
 * `stop()` resolves to an audio File (or null if nothing was recorded).
 * `supported` is false on browsers without microphone/MediaRecorder access.
 */
export default function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const resolveRef = useRef(null);

  // Detected after mount so server and client render the same markup.
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined");
  }, []);

  useEffect(() => {
    if (!recording) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const start = useCallback(async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const file = blob.size ? new File([blob], `voice-note-${Date.now()}.webm`, { type: blob.type }) : null;
        resolveRef.current?.(file);
        resolveRef.current = null;
      };
      recorder.start();
      recorderRef.current = recorder;
      setSeconds(0);
      setRecording(true);
    } catch {
      setError("Microphone access was blocked. Allow it in your browser to record a question.");
    }
  }, []);

  const stop = useCallback(
    () =>
      new Promise((resolve) => {
        const recorder = recorderRef.current;
        if (!recorder || recorder.state === "inactive") return resolve(null);
        resolveRef.current = resolve;
        recorder.stop();
        setRecording(false);
      }),
    []
  );

  return { supported, recording, seconds, error, start, stop };
}
