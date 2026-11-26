/** Display formatting helpers (pure functions). */

/** "Amna Riaz" -> "AR" */
export function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** 400 -> "6h 40m", 45 -> "45m", 120 -> "2h" */
export function formatStudyTime(totalMinutes = 0) {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Seconds -> "18 min" / "1h 05m" */
export function formatMediaDuration(seconds = 0) {
  const totalMin = Math.round(seconds / 60);
  if (totalMin < 60) return `${Math.max(1, totalMin)} min`;
  const h = Math.floor(totalMin / 60);
  const m = String(totalMin % 60).padStart(2, "0");
  return `${h}h ${m}m`;
}

/** Date -> "Just now" / "5m ago" / "2h ago" / "Yesterday" / "3d ago" / "12 Oct" */
export function formatRelativeTime(date, now = new Date()) {
  const diffMin = Math.floor((now - date) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;

  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return "Yesterday";
  if (diffD < 7) return `${diffD}d ago`;

  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isYesterday(date, now) {
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  return isSameDay(date, y);
}

/** Date -> "9:20 AM" */
export function formatClockTime(date) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** Date -> "Today" / "Yesterday" / "12 Oct" (section headings) */
export function formatDayLabel(date, now = new Date()) {
  if (isSameDay(date, now)) return "Today";
  if (isYesterday(date, now)) return "Yesterday";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Notification timestamp: today -> "9:20 AM", otherwise the day label. */
export function formatNotificationTime(date, now = new Date()) {
  return isSameDay(date, now) ? formatClockTime(date) : formatDayLabel(date, now);
}

/** Future date -> "Starts tomorrow" / "Starts in 3 days" / "Starts next week" / "Starts 12 Oct" */
export function formatStartsIn(date, now = new Date()) {
  const days = Math.ceil((date - now) / 86_400_000);
  if (days <= 0) return "Available now";
  if (days === 1) return "Starts tomorrow";
  if (days < 7) return `Starts in ${days} days`;
  if (days < 14) return "Starts next week";
  return `Starts ${date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}

/** Week range -> "6–12 September" (same month) or "29 Sep – 5 Oct" */
export function formatWeekRange(start, end) {
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${start.toLocaleDateString("en-GB", { month: "long" })}`;
  }
  const short = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${short(start)} – ${short(end)}`;
}

/** Date -> "YYYY-MM-DD" (local) */
export function toISODate(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Date -> "05 Oct" */
export function formatShortDate(date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

/** Seconds -> "10:42" / "1:02:03" */
export function formatClipLength(seconds = 0) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** Bytes -> "18.6 MB" */
export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const UPLOAD_TYPE_LABELS = {
  pdf: "PDF",
  document: "Document",
  slides: "Slides",
  image: "Image",
  images: "Images",
  handwritten: "Handwritten Notes",
  audio: "Audio",
  video: "Video",
  text: "Text note",
};

/** Course material -> "PDF · 32 pages · 05 Oct" / "Audio · 10:42 · 04 Oct" */
export function formatUploadMeta(item) {
  const parts = [UPLOAD_TYPE_LABELS[item.type] ?? "File"];
  if (item.pageCount) parts.push(`${item.pageCount} ${item.pageCount === 1 ? "page" : "pages"}`);
  if (item.fileCount) parts.push(`${item.fileCount} ${item.fileCount === 1 ? "file" : "files"}`);
  if (item.durationSeconds) parts.push(formatClipLength(item.durationSeconds));
  parts.push(formatShortDate(item.uploadedAt));
  return parts.join(" · ");
}

/** Uploader -> "Dr. Ayesha Khan · Teacher" / "Me" */
export function formatUploader(uploader) {
  if (uploader.role === "me") return "Me";
  const role = uploader.role === "teacher" ? "Teacher" : "Student";
  return `${uploader.name} · ${role}`;
}

const TYPE_LABELS = {
  pdf: "PDF",
  document: "Document",
  images: "Images",
  handwritten: "Handwritten Notes",
  audio: "Audio",
  video: "Video",
  image: "Image",
  text: "Note",
  slides: "Slides",
};

/** Material -> "PDF · 32 pages · 2h ago" */
export function formatMaterialMeta(material, now = new Date()) {
  const parts = [TYPE_LABELS[material.type] ?? "File"];
  if (material.pageCount) parts.push(`${material.pageCount} ${material.pageCount === 1 ? "page" : "pages"}`);
  if (material.durationSeconds) parts.push(formatMediaDuration(material.durationSeconds));
  parts.push(formatRelativeTime(material.updatedAt, now));
  return parts.join(" · ");
}
