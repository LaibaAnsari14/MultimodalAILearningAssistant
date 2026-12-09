"use client";

import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import avatarService, { AVATAR_TYPES } from "@/services/avatarService";

/**
 * Avatar with a camera button to change the profile photo, plus "Remove photo".
 *
 * @param {{ name: string, src: string|null, onChange?: (url: string|null) => void,
 *   className?: string, tone?: "light"|"dark" }} props
 *   tone - "dark" for use on the navy identity banner (light text)
 */
export default function AvatarEditor({ name, src, onChange, className = "w-[64px] h-[64px] text-[20px]", tone = "light" }) {
  const input = useRef(null);
  const [url, setUrl] = useState(src);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      const next = await action();
      setUrl(next);
      onChange?.(next);
    } catch (e) {
      setError(e.message || "Couldn’t update your photo.");
    } finally {
      setBusy(false);
    }
  };

  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (file) run(() => avatarService.upload(file));
  };

  const muted = tone === "dark" ? "text-[#CAD0EE] hover:text-white" : "text-curio-accent hover:underline";

  return (
    <div className="flex flex-col items-center gap-1 flex-shrink-0">
      <div className="relative">
        <Avatar name={name} src={url} className={className} />
        {busy && (
          <span className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-white animate-spin" aria-label="Uploading photo" />
          </span>
        )}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={url ? "Change profile photo" : "Add profile photo"}
          title={url ? "Change photo" : "Add photo"}
          className="absolute -bottom-0.5 -right-0.5 w-[26px] h-[26px] rounded-full bg-curio-primary text-white border-2 border-white flex items-center justify-center shadow hover:bg-curio-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent disabled:opacity-60"
        >
          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <input ref={input} type="file" accept={AVATAR_TYPES.join(",")} className="hidden" onChange={pick} />
      </div>
      {url && !busy && (
        <button type="button" onClick={() => run(() => avatarService.remove())} className={`text-[11px] font-semibold ${muted}`}>
          Remove photo
        </button>
      )}
      {error && (
        <p role="alert" className={`max-w-[160px] text-center text-[11px] ${tone === "dark" ? "text-[#FFC9CF]" : "text-[#D63A4A]"}`}>
          {error}
        </p>
      )}
    </div>
  );
}
