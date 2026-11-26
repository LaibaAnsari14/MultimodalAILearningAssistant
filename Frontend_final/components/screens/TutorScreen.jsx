"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { History } from "lucide-react";

import ROUTES from "@/config/routes";
import tutorService from "@/services/tutorService";
import useAsyncData from "@/hooks/useAsyncData";

import IconButton from "@/components/ui/IconButton";
import ErrorState from "@/components/ui/ErrorState";
import UserMessage from "@/components/tutor/UserMessage";
import AssistantMessage from "@/components/tutor/AssistantMessage";
import TutorComposer from "@/components/tutor/TutorComposer";

const DEFAULT_COURSE = "anndl";

/**
 * Screen: AI Tutor (web view)
 * Course-scoped chat. Answers render from typed blocks (text, formula,
 * cited diagram). Composer supports files, photos and voice notes.
 */
export default function TutorScreen() {
  const params = useSearchParams();
  const courseId = params.get("course") ?? DEFAULT_COURSE;

  const fetchConversation = useCallback(() => tutorService.getConversation(courseId), [courseId]);
  const { data, loading, error, reload } = useAsyncData(fetchConversation);

  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    if (data) setMessages(data.messages);
  }, [data]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending]);

  const send = async ({ text, files }) => {
    setSending(true);
    setSendError("");
    // Show the question immediately; replace with the stored copy when the reply arrives.
    const optimisticId = `pending-${Date.now()}`;
    const optimistic = {
      id: optimisticId,
      role: "user",
      text: text || null,
      attachments: files.map((f, i) => ({
        id: `${optimisticId}-${i}`,
        kind: f.type.startsWith("image/") ? "image" : f.type.startsWith("audio/") ? "audio" : "file",
        url: URL.createObjectURL(f),
        name: f.name,
      })),
      blocks: [],
    };
    setMessages((m) => [...m, optimistic]);
    try {
      const [stored, reply] = await tutorService.send({ courseId: data?.course.id ?? courseId, text, files });
      setMessages((m) => [...m.filter((x) => x.id !== optimisticId), stored, reply]);
    } catch (err) {
      setSendError(err.message || "Couldn’t reach the tutor. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[860px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <header className="flex items-start gap-3 motion-safe:animate-fadeIn">
        <div className="flex-1 min-w-0">
          <h1 className="text-[22px] lg:text-[26px] font-bold tracking-tight text-curio-ink">AI Tutor</h1>
          <p className="text-[11.5px] lg:text-[13px] text-curio-muted truncate">{data?.course.title ?? " "}</p>
        </div>
        <IconButton icon={History} label="Conversation history" href={ROUTES.tutorHistory} className="!text-curio-primary" />
      </header>

      <section aria-label="Conversation" aria-live="polite" className="flex-1 mt-4 space-y-3.5 pb-4">
        {loading && !data ? (
          <div className="space-y-3" aria-busy="true">
            <div className="ml-auto h-[120px] w-[122px] rounded-[8px] bg-[#E1E4F0] animate-pulse" />
            <div className="ml-auto h-[48px] w-2/3 rounded-[16px] bg-[#E1E4F0] animate-pulse" />
            <div className="h-[180px] rounded-[18px] bg-[#E1E4F0] animate-pulse" />
          </div>
        ) : error && !data ? (
          <ErrorState title="Couldn’t load the conversation" message={error.message} onRetry={reload} />
        ) : (
          messages.map((m) => (m.role === "user" ? <UserMessage key={m.id} message={m} /> : <AssistantMessage key={m.id} message={m} />))
        )}

        {sending && (
          <div className="inline-flex items-center gap-1.5 px-4 py-3 rounded-[16px] bg-white border border-[#E6E8F2]" aria-label="Tutor is typing">
            {[0, 1, 2].map((i) => (
              <span key={i} className="w-2 h-2 rounded-full bg-curio-accent/60 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </div>
        )}
        {sendError && (
          <p role="alert" className="text-[13px] text-red-500">
            {sendError}
          </p>
        )}
        <div ref={endRef} />
      </section>

      <div className="sticky bottom-[72px] lg:bottom-0 z-20 -mx-5 md:-mx-8 px-5 md:px-8 pt-3 pb-3 lg:pb-6 bg-gradient-to-t from-curio-canvas via-curio-canvas to-transparent">
        <TutorComposer onSend={send} sending={sending} />
      </div>
    </div>
  );
}
