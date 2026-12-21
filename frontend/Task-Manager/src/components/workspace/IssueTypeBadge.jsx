import React from "react";
import { LuBookmark, LuBug, LuSquareCheck, LuZap } from "react-icons/lu";

export const ISSUE_TYPES = ["Task", "Bug", "Story", "Epic"];

const TYPE_CONFIG = {
  Task: {
    Icon: LuSquareCheck,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-900/30",
  },
  Bug: {
    Icon: LuBug,
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-50 dark:bg-red-900/30",
  },
  Story: {
    Icon: LuBookmark,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-900/30",
  },
  Epic: {
    Icon: LuZap,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-50 dark:bg-purple-900/30",
  },
};

export default function IssueTypeBadge({ type = "Task", showLabel = false }) {
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.Task;
  const Icon = cfg.Icon;

  if (!showLabel) {
    return (
      <span
        title={type}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-md ${cfg.bg} ${cfg.color} shrink-0`}
      >
        <Icon className="text-sm" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.color}`}
    >
      <Icon className="text-sm" />
      <span>{type}</span>
    </span>
  );
}
