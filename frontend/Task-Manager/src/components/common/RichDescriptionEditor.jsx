import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  LuCheck,
  LuCode,
  LuEye,
  LuHeading2,
  LuImagePlus,
  LuList,
  LuListChecks,
  LuPencil,
} from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";

export async function uploadPastedOrSelectedImage(file) {
  const formData = new FormData();
  formData.append("image", file);
  const res = await axiosInstance.post(
    API_PATHS.IMAGES.UPLOAD_GENERAL_IMAGE,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return res.data?.imageUrl;
}

const IMAGE_LINE_RE = /^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/;
const CHECKBOX_LINE_RE = /^-\s*\[( |x|X)\]\s*(.*)$/;
const BULLET_LINE_RE = /^-\s+(.*)$/;

export function RichDescriptionRenderer({
  content = "",
  onToggleCheckbox,
  emptyText = "No description provided.",
}) {
  if (!content || !content.trim()) {
    return (
      <p className="text-sm text-gray-400 dark:text-gray-500">{emptyText}</p>
    );
  }

  const lines = content.split("\n");

  return (
    <div className="space-y-1.5 text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        const imgMatch = trimmed.match(IMAGE_LINE_RE);
        if (imgMatch) {
          return (
            <div key={idx} className="my-2">
              <a
                href={imgMatch[2]}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 hover:opacity-95 transition"
              >
                <img
                  src={imgMatch[2]}
                  alt={imgMatch[1] || "Pasted image"}
                  className="max-h-72 object-contain bg-gray-50 dark:bg-slate-900"
                />
              </a>
            </div>
          );
        }

        const checkMatch = trimmed.match(CHECKBOX_LINE_RE);
        if (checkMatch) {
          const checked = checkMatch[1].toLowerCase() === "x";
          const label = checkMatch[2];
          return (
            <button
              key={idx}
              type="button"
              disabled={!onToggleCheckbox}
              onClick={() => onToggleCheckbox?.(idx, !checked)}
              className={`w-full flex items-start gap-2.5 px-2 py-1 rounded-lg text-left transition ${
                onToggleCheckbox
                  ? "hover:bg-gray-100/80 dark:hover:bg-slate-700/50 cursor-pointer"
                  : "cursor-default"
              }`}
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition shrink-0 ${
                  checked
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 dark:border-slate-500 bg-white dark:bg-slate-800"
                }`}
              >
                {checked && <LuCheck className="text-xs stroke-[3]" />}
              </span>
              <span
                className={`transition-colors ${
                  checked
                    ? "line-through decoration-gray-400 text-gray-400 dark:text-gray-500"
                    : "text-gray-800 dark:text-gray-100"
                }`}
              >
                {label || "Untitled item"}
              </span>
            </button>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h4
              key={idx}
              className="text-base font-bold text-gray-800 dark:text-gray-100 pt-1"
            >
              {trimmed.slice(3)}
            </h4>
          );
        }

        if (trimmed.startsWith("# ")) {
          return (
            <h3
              key={idx}
              className="text-lg font-bold text-gray-800 dark:text-gray-100 pt-1"
            >
              {trimmed.slice(2)}
            </h3>
          );
        }

        const bulletMatch = trimmed.match(BULLET_LINE_RE);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-gray-500 dark:bg-gray-400 shrink-0" />
              <span>{bulletMatch[1]}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-wrap">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export default function RichDescriptionEditor({
  name = "description",
  value = "",
  onChange,
  onBlur,
  disabled = false,
  rows = 5,
  maxLength = 2000,
  placeholder = "Describe the task... Paste screenshots (Ctrl+V) or use - [ ] for checkboxes",
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState("edit"); // "edit" | "preview"

  const emitChange = (nextVal) => {
    const clamped =
      typeof maxLength === "number" ? nextVal.slice(0, maxLength) : nextVal;
    onChange?.({ target: { name, value: clamped } });
  };

  const insertAtCursor = (snippet) => {
    const el = textareaRef.current;
    const current = value || "";
    if (!el) {
      emitChange(current ? `${current}\n${snippet}` : snippet);
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const before = current.slice(0, start);
    const after = current.slice(end);
    const prefix = before && !before.endsWith("\n") ? "\n" : "";
    const next = `${before}${prefix}${snippet}${after}`;
    emitChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + prefix.length + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleImageFile = async (file) => {
    if (!file || disabled) return;
    setUploading(true);
    try {
      const imageUrl = await uploadPastedOrSelectedImage(file);
      if (imageUrl) {
        insertAtCursor(`![image](${imageUrl})\n`);
        toast.success("Image pasted into description");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to upload pasted image",
      );
    } finally {
      setUploading(false);
    }
  };

  const handlePaste = async (e) => {
    if (disabled) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) await handleImageFile(file);
        return;
      }
    }
  };

  const handleToggleCheckbox = (lineIdx, checked) => {
    if (disabled) return;
    const lines = (value || "").split("\n");
    const target = lines[lineIdx];
    if (!target) return;
    lines[lineIdx] = target.replace(
      /^(\s*-\s*)\[( |x|X)\]/,
      `$1[${checked ? "x" : " "}]`,
    );
    emitChange(lines.join("\n"));
  };

  const hasRichPreview =
    value &&
    (IMAGE_LINE_RE.test(value) ||
      value.includes("![") ||
      /-\s*\[( |x|X)\]/.test(value));

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:ring-blue-900/30 transition">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 flex-wrap">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => insertAtCursor("## Heading")}
            className="p-1.5 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-slate-700 disabled:opacity-40"
            title="Insert Heading"
          >
            <LuHeading2 className="text-base" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => insertAtCursor("- ")}
            className="p-1.5 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-slate-700 disabled:opacity-40"
            title="Insert Bullet List"
          >
            <LuList className="text-base" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => insertAtCursor("- [ ] ")}
            className="p-1.5 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-slate-700 disabled:opacity-40"
            title="Insert Checkbox"
          >
            <LuListChecks className="text-base" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => insertAtCursor("`code`")}
            className="p-1.5 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-slate-700 disabled:opacity-40"
            title="Insert Code"
          >
            <LuCode className="text-base" />
          </button>
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
            title="Upload or Paste Image (Ctrl+V)"
          >
            <LuImagePlus className="text-base" />
            <span>{uploading ? "Uploading..." : "Image / Ctrl+V"}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImageFile(f);
              e.target.value = "";
            }}
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode("edit")}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition ${
              mode === "edit"
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            <LuPencil className="text-xs" /> Edit
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition ${
              mode === "preview"
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            <LuEye className="text-xs" /> Preview
          </button>
        </div>
      </div>

      {/* Editor or Preview */}
      {mode === "edit" ? (
        <textarea
          ref={textareaRef}
          name={name}
          value={value}
          disabled={disabled}
          onChange={(e) => emitChange(e.target.value)}
          onPaste={handlePaste}
          onBlur={onBlur}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          className="w-full px-4 py-3 text-sm bg-transparent text-gray-800 dark:text-gray-100 placeholder-gray-400 outline-none resize-y"
        />
      ) : (
        <div className="p-4 min-h-28">
          <RichDescriptionRenderer
            content={value}
            onToggleCheckbox={disabled ? undefined : handleToggleCheckbox}
          />
        </div>
      )}

      {/* Live Inline Preview strip when images or checkboxes exist in Edit mode */}
      {mode === "edit" && hasRichPreview && (
        <div className="px-4 py-3 border-t border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
            Preview
          </p>
          <RichDescriptionRenderer
            content={value}
            onToggleCheckbox={disabled ? undefined : handleToggleCheckbox}
          />
        </div>
      )}
    </div>
  );
}
