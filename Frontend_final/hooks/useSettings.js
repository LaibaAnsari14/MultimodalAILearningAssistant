"use client";

import { useCallback, useState } from "react";
import settingsService from "@/services/settingsService";
import useAsyncData from "./useAsyncData";

const fetchSettings = () => settingsService.getSettings();

/**
 * Settings with optimistic updates: the UI changes instantly, then syncs.
 * On failure the previous value is restored and `saveError` is set.
 */
export default function useSettings() {
  const { data, loading, error, reload } = useAsyncData(fetchSettings);
  const [local, setLocal] = useState(null); // latest edited copy; null until first change
  const [saveError, setSaveError] = useState(null);

  const settings = local ?? data;

  const update = useCallback(
    async (patch) => {
      const previous = settings;
      setLocal({ ...previous, ...patch });
      setSaveError(null);
      try {
        setLocal(await settingsService.updateSettings(patch));
      } catch (err) {
        setLocal(previous);
        setSaveError(err.message || "Couldn’t save your changes.");
      }
    },
    [settings]
  );

  return {
    settings,
    loading: loading && !settings,
    error: settings ? null : error,
    reload,
    update,
    saveError,
  };
}
