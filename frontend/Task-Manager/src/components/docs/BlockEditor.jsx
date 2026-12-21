import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  LuCheck,
  LuCode,
  LuGripVertical,
  LuHeading1,
  LuHeading2,
  LuImagePlus,
  LuInfo,
  LuList,
  LuListChecks,
  LuMinus,
  LuPlus,
  LuTrash2,
  LuType,
} from "react-icons/lu";
import { uploadPastedOrSelectedImage } from "../common/RichDescriptionEditor";

const SLASH_OPTIONS = [
  { type: "paragraph", label: "Text", desc: "Plain paragraph", Icon: LuType },
  { type: "heading1", label: "Heading 1", desc: "Large section title", Icon: LuHeading1 },
  { type: "heading2", label: "Heading 2", desc: "Medium section title", Icon: LuHeading2 },
  { type: "bullet", label: "Bullet List", desc: "Simple bullet item", Icon: LuList },
  { type: "todo", label: "To-do", desc: "Checkbox with strikethrough", Icon: LuListChecks },
  { type: "callout", label: "Callout", desc: "Highlighted note box", Icon: LuInfo },
  { type: "code", label: "Code Block", desc: "Snippet or command", Icon: LuCode },
  { type: "image", label: "Image", desc: "Upload or paste image", Icon: LuImagePlus },
  { type: "divider", label: "Divider", desc: "Horizontal line", Icon: LuMinus },
];

const createBlock = (type = "paragraph", text = "") => ({
  id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  type,
  text,
  checked: false,
});

function SortableBlockRow({
  block,
  index,
  canWrite,
  slashBlockId,
  onUpdate,
  onInsertAfter,
  onRemove,
  onTextChange,
  onApplySlash,
  onPasteImage,
  onPickImage,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id, disabled: !canWrite });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative flex items-start gap-1.5 rounded-lg hover:bg-gray-50/70 dark:hover:bg-slate-700/30 px-1 py-0.5 transition"
    >
      {/* Notion-style visible drag handle & quick controls */}
      {canWrite && (
        <div className="flex items-center gap-0.5 pt-1.5 shrink-0 opacity-40 group-hover:opacity-100 transition">
          <button
            type="button"
            onClick={() => onInsertAfter(index, "paragraph")}
            className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-700"
            title="Add block below"
          >
            <LuPlus className="text-sm" />
          </button>
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
            aria-label="Drag block"
          >
            <LuGripVertical className="text-sm" />
          </button>
        </div>
      )}

      {/* Block Body */}
      <div className="flex-1 min-w-0 relative">
        {block.type === "divider" ? (
          <div className="py-3">
            <hr className="border-gray-200 dark:border-slate-700" />
          </div>
        ) : block.type === "image" ? (
          <div className="py-1.5">
            {block.text ? (
              <div className="relative inline-block group/img">
                <img
                  src={block.text}
                  alt="Document image"
                  className="max-h-80 rounded-xl border border-gray-200 dark:border-slate-700 object-contain bg-gray-50 dark:bg-slate-900"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={!canWrite}
                onClick={() => onPickImage(block.id)}
                className="w-full py-6 px-4 rounded-xl border border-dashed border-gray-300 dark:border-slate-600 bg-gray-50 dark:bg-slate-900/40 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center gap-2 transition"
              >
                <LuImagePlus className="text-lg" />
                <span>Click to upload image or paste screenshot (Ctrl+V)</span>
              </button>
            )}
          </div>
        ) : block.type === "todo" ? (
          <div className="flex items-start gap-2.5 py-1">
            <button
              type="button"
              disabled={!canWrite}
              onClick={() => onUpdate(block.id, { checked: !block.checked })}
              className={`mt-1 w-4.5 h-4.5 rounded flex items-center justify-center border shrink-0 transition ${
                block.checked
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-300 dark:border-slate-500 bg-white dark:bg-slate-800 hover:border-blue-500"
              }`}
              aria-label="Toggle to-do"
            >
              {block.checked && <LuCheck className="text-xs stroke-[3]" />}
            </button>
            <input
              type="text"
              disabled={!canWrite}
              value={block.text}
              onPaste={(e) => onPasteImage(e, index)}
              onChange={(e) => onTextChange(block, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onInsertAfter(index, "todo");
                } else if (e.key === "Backspace" && !block.text) {
                  e.preventDefault();
                  onRemove(index);
                }
              }}
              placeholder="To-do item..."
              className={`w-full bg-transparent text-sm focus:outline-none py-0.5 transition-colors ${
                block.checked
                  ? "line-through decoration-gray-400 text-gray-400 dark:text-gray-500"
                  : "text-gray-800 dark:text-gray-100"
              }`}
            />
          </div>
        ) : block.type === "bullet" ? (
          <div className="flex items-start gap-2.5 py-1">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-gray-500 dark:bg-gray-400 shrink-0" />
            <input
              type="text"
              disabled={!canWrite}
              value={block.text}
              onPaste={(e) => onPasteImage(e, index)}
              onChange={(e) => onTextChange(block, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onInsertAfter(index, "bullet");
                } else if (e.key === "Backspace" && !block.text) {
                  e.preventDefault();
                  onRemove(index);
                }
              }}
              placeholder="List item..."
              className="w-full bg-transparent text-sm text-gray-800 dark:text-gray-100 focus:outline-none py-0.5"
            />
          </div>
        ) : block.type === "callout" ? (
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/60">
            <LuInfo className="text-lg text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <textarea
              rows={2}
              disabled={!canWrite}
              value={block.text}
              onPaste={(e) => onPasteImage(e, index)}
              onChange={(e) => onTextChange(block, e.target.value)}
              placeholder="Callout note..."
              className="w-full bg-transparent text-sm text-gray-800 dark:text-gray-100 focus:outline-none resize-none"
            />
          </div>
        ) : block.type === "code" ? (
          <textarea
            rows={3}
            disabled={!canWrite}
            value={block.text}
            onChange={(e) => onTextChange(block, e.target.value)}
            placeholder="Write code or command..."
            className="w-full rounded-xl bg-slate-900 text-slate-100 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        ) : block.type === "heading1" ? (
          <input
            type="text"
            disabled={!canWrite}
            value={block.text}
            onPaste={(e) => onPasteImage(e, index)}
            onChange={(e) => onTextChange(block, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onInsertAfter(index, "paragraph");
              }
            }}
            placeholder="Heading 1"
            className="w-full bg-transparent text-2xl font-bold text-gray-800 dark:text-gray-100 focus:outline-none py-1"
          />
        ) : block.type === "heading2" ? (
          <input
            type="text"
            disabled={!canWrite}
            value={block.text}
            onPaste={(e) => onPasteImage(e, index)}
            onChange={(e) => onTextChange(block, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onInsertAfter(index, "paragraph");
              }
            }}
            placeholder="Heading 2"
            className="w-full bg-transparent text-lg font-bold text-gray-800 dark:text-gray-100 focus:outline-none py-1"
          />
        ) : (
          <input
            type="text"
            disabled={!canWrite}
            value={block.text}
            onPaste={(e) => onPasteImage(e, index)}
            onChange={(e) => onTextChange(block, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onInsertAfter(index, "paragraph");
              } else if (e.key === "Backspace" && !block.text) {
                e.preventDefault();
                onRemove(index);
              }
            }}
            placeholder="Type '/' for commands, paste screenshot (Ctrl+V), or write..."
            className="w-full bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none py-1.5"
          />
        )}

        {/* Slash Command Menu */}
        {canWrite && slashBlockId === block.id && (
          <div className="absolute left-0 top-full mt-1 z-30 w-64 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 shadow-xl p-1.5 space-y-0.5">
            <p className="px-2.5 py-1 text-xs font-semibold uppercase text-gray-400">
              Turn into
            </p>
            {SLASH_OPTIONS.map(({ type, label, desc, Icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => onApplySlash(block.id, type)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-blue-50 dark:hover:bg-slate-700 transition"
              >
                <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-200 flex items-center justify-center shrink-0">
                  <Icon className="text-base" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100 leading-4">
                    {label}
                  </p>
                  <p className="text-xs text-gray-400">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Delete Block Button */}
      {canWrite && (
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="opacity-0 group-hover:opacity-100 p-1.5 mt-1 rounded text-gray-400 hover:text-red-500 transition shrink-0"
          title="Delete block"
        >
          <LuTrash2 className="text-sm" />
        </button>
      )}
    </div>
  );
}

export default function BlockEditor({ blocks = [], canWrite = true, onChange }) {
  const [slashBlockId, setSlashBlockId] = useState(null);
  const [imageTargetBlockId, setImageTargetBlockId] = useState(null);
  const fileInputRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const safeBlocks = blocks.length > 0 ? blocks : [createBlock("paragraph")];

  const updateBlock = (id, patch) => {
    const next = safeBlocks.map((b) => (b.id === id ? { ...b, ...patch } : b));
    onChange(next);
  };

  const insertAfter = (index, type = "paragraph", text = "") => {
    const next = [...safeBlocks];
    next.splice(index + 1, 0, createBlock(type, text));
    onChange(next);
  };

  const removeBlock = (index) => {
    if (safeBlocks.length <= 1) {
      onChange([createBlock("paragraph")]);
      return;
    }
    onChange(safeBlocks.filter((_, i) => i !== index));
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = safeBlocks.findIndex((b) => b.id === active.id);
    const newIndex = safeBlocks.findIndex((b) => b.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onChange(arrayMove(safeBlocks, oldIndex, newIndex));
    }
  };

  const handleTextChange = (block, value) => {
    if (value === "/") {
      setSlashBlockId(block.id);
    } else if (slashBlockId === block.id && !value.startsWith("/")) {
      setSlashBlockId(null);
    }
    updateBlock(block.id, { text: value });
  };

  const applySlashType = (blockId, type) => {
    updateBlock(blockId, { type, text: "" });
    setSlashBlockId(null);
  };

  const handlePasteImage = async (e, index) => {
    if (!canWrite) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) return;
        const loadingToast = toast.loading("Uploading pasted image...");
        try {
          const url = await uploadPastedOrSelectedImage(file);
          toast.dismiss(loadingToast);
          if (url) {
            insertAfter(index, "image", url);
            toast.success("Image pasted");
          }
        } catch {
          toast.dismiss(loadingToast);
          toast.error("Failed to upload image");
        }
        return;
      }
    }
  };

  const handlePickImage = (blockId) => {
    setImageTargetBlockId(blockId);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const loadingToast = toast.loading("Uploading image...");
    try {
      const url = await uploadPastedOrSelectedImage(file);
      toast.dismiss(loadingToast);
      if (url) {
        if (imageTargetBlockId) {
          updateBlock(imageTargetBlockId, { type: "image", text: url });
        } else {
          insertAfter(safeBlocks.length - 1, "image", url);
        }
        toast.success("Image added");
      }
    } catch {
      toast.dismiss(loadingToast);
      toast.error("Failed to upload image");
    } finally {
      setImageTargetBlockId(null);
    }
  };

  return (
    <div className="space-y-1.5">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={safeBlocks.map((b) => b.id)}
          strategy={verticalListSortingStrategy}
        >
          {safeBlocks.map((block, index) => (
            <SortableBlockRow
              key={block.id}
              block={block}
              index={index}
              canWrite={canWrite}
              slashBlockId={slashBlockId}
              onUpdate={updateBlock}
              onInsertAfter={insertAfter}
              onRemove={removeBlock}
              onTextChange={handleTextChange}
              onApplySlash={applySlashType}
              onPasteImage={handlePasteImage}
              onPickImage={handlePickImage}
            />
          ))}
        </SortableContext>
      </DndContext>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {canWrite && (
        <div className="pt-3 flex flex-wrap gap-1.5 border-t border-gray-100 dark:border-slate-700/60 mt-3">
          {SLASH_OPTIONS.slice(0, 8).map(({ type, label, Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                if (type === "image") {
                  setImageTargetBlockId(null);
                  fileInputRef.current?.click();
                } else {
                  insertAfter(safeBlocks.length - 1, type);
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-slate-700/70 text-gray-600 dark:text-gray-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 transition"
            >
              <Icon className="text-sm" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
