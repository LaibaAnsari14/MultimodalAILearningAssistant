/**
 * Material types offered on the Add Material screen.
 * `accept` feeds the file picker; `maxBytes` is checked before upload.
 * `kind: "text"` shows a text area instead of a file drop zone.
 */

import { FileText, Image as ImageIcon, Mic, NotebookPen, ScanLine } from "lucide-react";

const MB = 1024 * 1024;

export const UPLOAD_TYPES = [
  {
    id: "document",
    apiType: "pdf",
    label: "Document",
    icon: FileText,
    kind: "file",
    accept: ".pdf,.doc,.docx,.ppt,.pptx",
    multiple: false,
    maxBytes: 50 * MB,
    prompt: "Choose a document to upload",
    hint: "Up to 50 MB · scanned pages supported",
  },
  {
    id: "image",
    apiType: "images",
    label: "Image",
    icon: ImageIcon,
    kind: "file",
    accept: "image/*",
    multiple: true,
    maxBytes: 20 * MB,
    prompt: "Choose images to upload",
    hint: "Up to 20 MB each · JPG, PNG",
  },
  {
    id: "handwritten",
    apiType: "handwritten",
    label: "Handwritten",
    icon: ScanLine,
    kind: "file",
    accept: "image/*,.pdf",
    multiple: true,
    maxBytes: 20 * MB,
    prompt: "Upload handwritten notes",
    hint: "Photos or scans · up to 20 MB each",
  },
  {
    id: "voice",
    apiType: "audio",
    label: "Voice",
    icon: Mic,
    kind: "file",
    accept: "audio/*",
    multiple: false,
    maxBytes: 200 * MB,
    prompt: "Choose a recording to upload",
    hint: "Up to 200 MB · MP3, M4A, WAV",
  },
  {
    id: "text",
    apiType: "text",
    label: "Text",
    icon: NotebookPen,
    kind: "text",
    prompt: "Type or paste your notes",
  },
];

export const VISIBILITY_OPTIONS = [
  { value: "private", label: "Only me" },
  { value: "public", label: "Public" },
];
