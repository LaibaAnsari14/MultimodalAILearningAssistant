"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import TextField from "./TextField";

/** Password input with lock icon and show/hide toggle. */
export default function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <TextField
      {...props}
      icon={Lock}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="p-1 -mr-1 rounded-md text-curio-muted transition-colors hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <ToggleIcon className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      }
    />
  );
}
