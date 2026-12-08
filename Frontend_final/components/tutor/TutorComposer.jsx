"use client";

import { useRef, useState } from "react";
import { ArrowUp, Camera, FileText, Mic, Plus, Square, X } from "lucide-react";
import useVoiceRecorder from "@/hooks/useVoiceRecorder";
import { formatClipLength } from "@/lib/format";

const ICON_BTN =
  "w-8 h-8 rounded-full flex items-center justify-center text-curio-primary transition-colors hover:bg-curio-canvas disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/**
 * Message box: attach a file (+), photo (camera), voice note (mic), and text.
 * Enter sends, Shift+Enter adds a new line.
 *
 * @param {(input: {text: string, files: File[]}) => Promise<void>} onSend
 * @param {boolean} sending
 * @param {boolean} [voiceEnabled=true] - show the mic for spoken questions (Whisper writes them down on the server)
 */
export default function TutorComposer({ onSend, sending, voiceEnabled = true }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const fileRef = useRef(null);
  const photoRef = useRef(null);
  const recorder = useVoiceRecorder();

  // One attachment per question (an image or a voice note); a new one replaces the previous one.
  const addFiles = (list) => setFiles(Array.from(list ?? []).slice(0, 1));
  const canSend = (text.trim() || files.length) && !sending && !recorder.recording;

  const send = async () => {
    if (!canSend) return;
    const payload = { text: text.trim(), files };
    setText("");
    setFiles([]);
    await onSend(payload);
  };

  const toggleRecording = async () => {
    if (recorder.recording) {
      const file = await recorder.stop();
      if (file) setFiles([file]);
    } else {
      recorder.start();
    }
  };

  return (
    <div className="rounded-[18px] bg-white border border-[#E2E5F0] shadow-[0_10px_30px_-18px_rgba(27,29,74,0.35)] px-2.5 py-2 transition-shadow focus-within:shadow-[0_10px_30px_-14px_rgba(27,29,74,0.45)]">
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 px-1 pb-2" aria-label="Attachments">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-curio-canvas text-[12px] text-curio-ink max-w-[220px]">
              <FileText className="w-3.5 h-3.5 text-curio-accent flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`Remove ${f.name}`}
                className="w-5 h-5 rounded-full flex items-center justify-center text-curio-muted hover:bg-white hover:text-curio-ink"
              >
                <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-1">
        <button type="button" onClick={() => fileRef.current?.click()} className={ICON_BTN} aria-label="Attach an image, screenshot or audio clip" disabled={sending}>
          <Plus className="w-[20px] h-[20px]" strokeWidth={1.8} />
        </button>
        <button type="button" onClick={() => photoRef.current?.click()} className={ICON_BTN} aria-label="Add a photo" disabled={sending}>
          <Camera className="w-[19px] h-[19px]" strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={toggleRecording}
          className={`${ICON_BTN} ${recorder.recording ? "!text-red-500 bg-red-50 animate-pulse" : ""}`}
          aria-label={recorder.recording ? "Stop recording" : "Record a voice question"}
          aria-pressed={recorder.recording}
          disabled={sending || !voiceEnabled || !recorder.supported}
          title={
            !voiceEnabled
              ? "Voice questions are turned off"
              : recorder.supported
                ? undefined
                : "Voice recording isn’t supported in this browser"
          }
        >
          {recorder.recording ? <Square className="w-[15px] h-[15px] fill-current" /> : <Mic className="w-[19px] h-[19px]" strokeWidth={1.7} />}
        </button>

        <label htmlFor="tutor-input" className="sr-only">
          Ask about your material
        </label>
        {recorder.recording ? (
          <span className="flex-1 px-2 text-[14px] text-red-500" aria-live="polite">
            Recording… {formatClipLength(recorder.seconds)}
          </span>
        ) : (
          <textarea
            id="tutor-input"
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask about your material — English or Roman Urdu"
            disabled={sending}
            className="flex-1 min-w-0 max-h-[120px] px-2 py-2 bg-transparent resize-none text-[14.5px] lg:text-[15px] text-curio-ink placeholder:text-curio-muted outline-none"
          />
        )}

        <button
          type="button"
          onClick={send}
          disabled={!canSend}
          aria-label="Send"
          className="w-[36px] h-[36px] lg:w-[40px] lg:h-[40px] rounded-[10px] bg-curio-primary text-white flex items-center justify-center flex-shrink-0 transition-all hover:bg-curio-accent active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
        >
          <ArrowUp className="w-[18px] h-[18px]" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      {recorder.error && <p className="px-2 pt-1 text-[12px] text-red-500">{recorder.error}</p>}

      <input ref={fileRef} type="file" className="sr-only" tabIndex={-1} accept="image/*,audio/*" onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
      <input ref={photoRef} type="file" className="sr-only" tabIndex={-1} accept="image/*" capture="environment" onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
    </div>
  );
}
