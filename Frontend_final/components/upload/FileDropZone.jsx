"use client";

import { useRef, useState } from "react";
import { CloudUpload, FileText } from "lucide-react";

/**
 * Dashed drop area: click to browse or drag & drop files.
 * @param {{prompt: string, hint: string, accept: string, multiple: boolean}} type
 * @param {File[]} files
 * @param {(files: FileList) => void} onFiles
 * @param {string} [error]
 */
export default function FileDropZone({ type, files, onFiles, error, disabled = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const open = () => !disabled && inputRef.current?.click();

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label={`${type.prompt}. ${type.hint}`}
        onClick={open}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open())}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) onFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center text-center px-4 py-6 lg:py-9 rounded-[16px] border-[1.5px] border-dashed cursor-pointer transition-all duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
            error
              ? "border-red-400 bg-red-50/60"
              : dragging
                ? "border-curio-primary bg-[#DCDFF7] scale-[1.01]"
                : "border-curio-accent/70 bg-[#E6E7F9] hover:bg-[#E0E2F7]"
          } ${disabled ? "opacity-70 cursor-not-allowed" : ""}`}
      >
        <span className="w-[48px] h-[48px] lg:w-[56px] lg:h-[56px] rounded-[12px] bg-white flex items-center justify-center text-curio-accent shadow-sm">
          <CloudUpload className="w-[22px] h-[22px]" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <p className="mt-3 text-[19px] lg:text-[22px] text-curio-ink">{type.prompt}</p>
        <p className="mt-1 text-[11px] lg:text-[12.5px] text-curio-muted">{type.hint}</p>

        {files.length > 0 && (
          <ul className="mt-2.5 space-y-1">
            {files.map((f) => (
              <li
                key={`${f.name}-${f.size}`}
                className="inline-flex items-center gap-1.5 text-[11.5px] lg:text-[12.5px] font-bold text-curio-accent max-w-full"
              >
                <FileText className="w-[13px] h-[13px] flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">{f.name}</span>
              </li>
            ))}
          </ul>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={type.accept}
          multiple={type.multiple}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="mt-1.5 text-[12px] text-red-500">{error}</p>}
    </div>
  );
}
