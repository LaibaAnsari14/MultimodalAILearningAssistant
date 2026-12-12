"use client";

import { useMemo, useRef, useState } from "react";
import { UPLOAD_TYPES } from "@/config/uploadTypes";
import materialsService from "@/services/materialsService";
import { formatFileSize } from "@/lib/format";

const stripExtension = (name) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

/**
 * Add Material form: type, files/text, subject, week, title, visibility,
 * validation and upload progress.
 *
 * @param {{initialCourseId?: string, onUploaded?: (result: {id: string, courseId: string}) => void}} options
 */
export default function useUploadMaterialForm({ initialCourseId = "", onUploaded } = {}) {
  const [typeId, setTypeId] = useState(UPLOAD_TYPES[0].id);
  const [files, setFiles] = useState([]);
  const [text, setText] = useState("");
  const [courseId, setCourseId] = useState(initialCourseId);
  const [title, setTitle] = useState("");
  const [weekNo, setWeekNo] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | uploading | done | error
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const titleTouched = useRef(false);

  const type = UPLOAD_TYPES.find((t) => t.id === typeId);
  const totalBytes = useMemo(
    () => (type.kind === "text" ? new Blob([text]).size : files.reduce((s, f) => s + f.size, 0)),
    [files, text, type.kind]
  );

  const clearError = (key) => errors[key] && setErrors((e) => ({ ...e, [key]: undefined }));

  const selectType = (id) => {
    if (status === "uploading") return;
    setTypeId(id);
    setFiles([]);
    setErrors({});
  };

  const selectFiles = (fileList) => {
    const picked = Array.from(fileList ?? []);
    if (picked.length === 0) return;
    const next = type.multiple ? picked : picked.slice(0, 1);
    const tooBig = next.find((f) => f.size > type.maxBytes);
    if (tooBig) {
      setErrors((e) => ({ ...e, files: `“${tooBig.name}” is larger than ${formatFileSize(type.maxBytes)}.` }));
      return;
    }
    setFiles(next);
    clearError("files");
    if (!titleTouched.current) setTitle(stripExtension(next[0].name));
  };

  const validate = () => {
    const e = {};
    if (type.kind === "text" ? !text.trim() : files.length === 0) {
      e.files = type.kind === "text" ? "Add some text to upload." : "Choose a file to upload.";
    }
    if (!courseId) e.courseId = "Choose a subject.";
    if (!weekNo) e.weekNo = "Choose the week this material belongs to.";
    if (!title.trim()) e.title = "Give your material a title.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (event) => {
    event?.preventDefault();
    if (status === "uploading" || !validate()) return;

    setStatus("uploading");
    setProgress(0);
    setUploadError("");
    try {
      const result = await materialsService.upload(
        { apiType: type.apiType, files, text, courseId, title: title.trim(), visibility, weekNo: Number(weekNo) },
        setProgress
      );
      setProgress(1);
      setStatus("done");
      onUploaded?.({ ...result, courseId });
    } catch (err) {
      setStatus("error");
      setUploadError(err.message || "Upload failed. Please try again.");
    }
  };

  return {
    type,
    typeId,
    selectType,
    files,
    selectFiles,
    clearFiles: () => setFiles([]),
    text,
    setText: (v) => {
      setText(v);
      clearError("files");
    },
    courseId,
    setCourseId: (v) => {
      setCourseId(v);
      clearError("courseId");
    },
    weekNo,
    setWeekNo: (v) => {
      setWeekNo(v);
      clearError("weekNo");
    },
    title,
    setTitle: (v) => {
      titleTouched.current = true;
      setTitle(v);
      clearError("title");
    },
    visibility,
    setVisibility,
    errors,
    status,
    progress,
    totalBytes,
    uploadError,
    submit,
  };
}
