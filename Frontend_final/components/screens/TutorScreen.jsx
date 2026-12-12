"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { History, Plus, Sparkles } from "lucide-react";

import tutorService from "@/services/tutorService";
import useAsyncData from "@/hooks/useAsyncData";

import IconButton from "@/components/ui/IconButton";
import ErrorState from "@/components/ui/ErrorState";
import UserMessage from "@/components/tutor/UserMessage";
import AssistantMessage from "@/components/tutor/AssistantMessage";
import TutorComposer from "@/components/tutor/TutorComposer";
import TutorScopePicker from "@/components/tutor/TutorScopePicker";
import TutorHistoryPanel from "@/components/tutor/TutorHistoryPanel";

/** Keep ?course=&thread= in the address bar without re-rendering the route. */
function syncUrl(courseId, threadId) {
  const params = new URLSearchParams();
  if (courseId) params.set("course", courseId);
  if (threadId) params.set("thread", threadId);
  const qs = params.toString();
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

/**
 * Screen: AI Tutor (web view)
 * Course-scoped chat. The student picks a course and optionally a lecture /
 * topic to focus answers. Conversations are saved and listed in the history
 * panel (top-right icon). Answers render from typed blocks (text, formula,
 * cited diagram). Composer supports files, photos and voice notes.
 */
export default function TutorScreen() {
  const params = useSearchParams();

  // Which conversation to load. Only changed by explicit navigation (course
  // switch, new chat, opening a past chat) — not when a new chat gets its id.
  const [view, setView] = useState(() => ({ courseId: params.get("course"), threadId: params.get("thread") }));
  const [threadId, setThreadId] = useState(view.threadId);
  const [scope, setScope] = useState({ lectureId: null, topicId: null });
  // Student uploads picked for the search (none by default).
  const [materialIds, setMaterialIds] = useState([]);

  const fetchCourses = useCallback(() => tutorService.getCourses(), []);
  const courses = useAsyncData(fetchCourses);

  const fetchConversation = useCallback(() => tutorService.getConversation(view.courseId, view.threadId), [view]);
  const { data, loading, error, reload } = useAsyncData(fetchConversation);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [threads, setThreads] = useState(null);
  const [threadsError, setThreadsError] = useState(null);

  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const endRef = useRef(null);

  // While a different conversation loads, `data` still holds the previous one.
  const courseId = loading ? (view.courseId ?? data?.course.id) : (data?.course.id ?? view.courseId);

  useEffect(() => {
    if (!data) return;
    setMessages(data.messages);
    setThreadId(data.threadId);
    // A past chat restores its lecture/topic; a new chat keeps the current pick.
    if (data.threadId) {
      setScope({ lectureId: data.scope.lectureId, topicId: data.scope.topicId });
      setMaterialIds(data.scope.materialIds ?? []);
    }
    syncUrl(data.course.id, data.threadId);
  }, [data]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending]);

  const loadThreads = useCallback(async () => {
    setThreadsError(null);
    try {
      setThreads(await tutorService.listThreads());
    } catch (err) {
      setThreadsError(err);
    }
  }, []);

  const openHistory = () => {
    setHistoryOpen(true);
    loadThreads();
  };
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const navigate = (next) => {
    setSendError("");
    setMessages([]);
    setThreadId(next.threadId);
    setView(next);
  };

  const startNewChat = () => {
    setHistoryOpen(false);
    navigate({ courseId, threadId: null });
  };

  const changeCourse = (id) => {
    setScope({ lectureId: null, topicId: null });
    setMaterialIds([]);
    navigate({ courseId: id, threadId: null });
  };

  const openThread = (thread) => {
    setHistoryOpen(false);
    if (thread.id !== threadId) navigate({ courseId: thread.course.id, threadId: thread.id });
  };

  const deleteThread = async (id) => {
    try {
      await tutorService.deleteThread(id);
      setThreads((list) => list?.filter((t) => t.id !== id) ?? list);
      if (id === threadId) {
        navigate({ courseId, threadId: null });
      }
    } catch (err) {
      window.alert(err.message || "Couldn’t delete that conversation.");
    }
  };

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
      const result = await tutorService.send({
        courseId,
        threadId,
        lectureId: scope.lectureId,
        topicId: scope.topicId,
        materialIds: materialIds.filter((id) => course?.studentMaterials.some((m) => m.id === id)),
        text,
        files,
      });
      setMessages((m) => [...m.filter((x) => x.id !== optimisticId), ...result.messages]);
      if (result.threadId !== threadId) {
        setThreadId(result.threadId);
        syncUrl(courseId, result.threadId);
      }
      if (threads) loadThreads();
    } catch (err) {
      setSendError(err.message || "Couldn’t reach the tutor. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const course = courses.data?.find((c) => c.id === courseId);
  const lecture = course?.lectures.find((l) => l.id === scope.lectureId);
  const topic = lecture?.topics.find((t) => t.id === scope.topicId);
  const focusLabel = topic?.title ?? lecture?.title ?? course?.title ?? data?.course.title;

  return (
    <div className="max-w-[860px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <header className="flex items-start gap-3 motion-safe:animate-fadeIn">
        <div className="flex-1 min-w-0">
          <h1 className="text-[22px] lg:text-[26px] font-bold tracking-tight text-curio-ink">AI Tutor</h1>
          <p className="text-[11.5px] lg:text-[13px] text-curio-muted truncate">{data?.course.title ?? " "}</p>
        </div>
        {messages.length > 0 && <IconButton icon={Plus} label="New chat" onClick={startNewChat} className="!text-curio-primary" />}
        <IconButton icon={History} label="Conversation history" onClick={openHistory} aria-haspopup="dialog" aria-expanded={historyOpen} className="!text-curio-primary" />
      </header>

      <div className="mt-3">
        {courses.error && !courses.data ? (
          <p className="text-[12.5px] text-red-500">
            Couldn’t load your courses.{" "}
            <button type="button" onClick={courses.reload} className="font-semibold underline">
              Retry
            </button>
          </p>
        ) : !courses.data ? (
          <div className="flex gap-2" aria-busy="true">
            <div className="h-[34px] w-[110px] rounded-full bg-[#E1E4F0] animate-pulse" />
            <div className="h-[34px] w-[150px] rounded-full bg-[#E1E4F0] animate-pulse" />
          </div>
        ) : (
          <TutorScopePicker
            courses={courses.data}
            courseId={courseId}
            lectureId={scope.lectureId}
            topicId={scope.topicId}
            onCourseChange={changeCourse}
            onScopeChange={setScope}
            materialIds={materialIds}
            onMaterialsChange={setMaterialIds}
            disabled={sending || loading}
          />
        )}
      </div>

      <section aria-label="Conversation" aria-live="polite" className="flex-1 mt-4 space-y-3.5 pb-4">
        {loading && !messages.length ? (
          <div className="space-y-3" aria-busy="true">
            <div className="ml-auto h-[48px] w-2/3 rounded-[16px] bg-[#E1E4F0] animate-pulse" />
            <div className="h-[180px] rounded-[18px] bg-[#E1E4F0] animate-pulse" />
          </div>
        ) : error && !messages.length ? (
          <ErrorState title="Couldn’t load the conversation" message={error.message} onRetry={reload} />
        ) : messages.length === 0 && !sending ? (
          <div className="flex flex-col items-center text-center pt-10 lg:pt-16 px-4 motion-safe:animate-fadeIn">
            <div className="w-12 h-12 rounded-[14px] bg-white border border-[#E6E8F2] flex items-center justify-center text-curio-accent">
              <Sparkles className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p className="mt-3 text-[16px] font-semibold text-curio-ink">What would you like to learn?</p>
            <p className="mt-1 max-w-[420px] text-[13px] text-curio-muted">
              {focusLabel ? (
                <>
                  Answers will focus on <span className="font-semibold text-curio-ink">{focusLabel}</span>. Pick a lecture or topic above to narrow it
                  down. Only your teachers’ materials are searched unless you add student uploads.
                </>
              ) : (
                "Pick a course, lecture or topic above, then ask a question or attach a photo of your notes."
              )}
            </p>
          </div>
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
        <TutorComposer onSend={send} sending={sending || loading} voiceEnabled />
      </div>

      <TutorHistoryPanel
        open={historyOpen}
        onClose={closeHistory}
        threads={threads}
        error={threadsError}
        activeThreadId={threadId}
        onSelect={openThread}
        onNewChat={startNewChat}
        onDelete={deleteThread}
        onRetry={loadThreads}
      />
    </div>
  );
}
