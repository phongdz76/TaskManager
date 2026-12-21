import { getAppLanguage } from "./appLanguage";

export const ALL_WORKFLOW_STATUSES = [
  "Pending",
  "In-Progress",
  "Code-Review",
  "Ready-for-QA",
  "Testing",
  "Completed",
];

export const JIRA_STATUS_STYLES = {
  Pending:
    "bg-amber-100 text-amber-800 border-amber-200/80 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700/50",
  "In-Progress":
    "bg-blue-100 text-blue-800 border-blue-200/80 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/50",
  "Code-Review":
    "bg-indigo-100 text-indigo-800 border-indigo-200/80 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700/50",
  "Ready-for-QA":
    "bg-purple-100 text-purple-800 border-purple-200/80 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-700/50",
  Testing:
    "bg-cyan-100 text-cyan-800 border-cyan-200/80 dark:bg-cyan-900/40 dark:text-cyan-300 dark:border-cyan-700/50",
  Completed:
    "bg-emerald-100 text-emerald-800 border-emerald-200/80 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700/50",
};

export const JIRA_PRIORITY_STYLES = {
  Low: "bg-emerald-100 text-emerald-800 border-emerald-200/80 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700/50",
  Medium:
    "bg-amber-100 text-amber-800 border-amber-200/80 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700/50",
  High: "bg-red-100 text-red-800 border-red-200/80 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700/50",
};

const STATUS_LABELS = {
  en: {
    Pending: "To Do",
    "In-Progress": "In Progress",
    "Code-Review": "Code Review",
    "Ready-for-QA": "Ready for QA",
    Testing: "Testing",
    Completed: "Done",
  },
  vi: {
    Pending: "Chờ xử lý",
    "In-Progress": "Đang thực hiện",
    "Code-Review": "Code Review",
    "Ready-for-QA": "Chờ QA",
    Testing: "Đang kiểm thử",
    Completed: "Hoàn thành",
  },
};

const LEGACY_STATUS_LABELS = {
  en: {
    Pending: "Pending",
    "In-Progress": "In Progress",
    "Code-Review": "Code Review",
    "Ready-for-QA": "Ready for QA",
    Testing: "Testing",
    Completed: "Completed",
  },
  vi: STATUS_LABELS.vi,
};

const PRIORITY_LABELS = {
  en: {
    Low: "Low",
    Medium: "Medium",
    High: "High",
  },
  vi: {
    Low: "Thấp",
    Medium: "Trung bình",
    High: "Cao",
  },
};

export function getStatusLabel(status, lang = getAppLanguage()) {
  return (
    LEGACY_STATUS_LABELS[lang]?.[status] ||
    LEGACY_STATUS_LABELS.en[status] ||
    status
  );
}

export function getBoardColumnLabel(status, lang = getAppLanguage()) {
  return STATUS_LABELS[lang]?.[status] || STATUS_LABELS.en[status] || status;
}

export function getPriorityLabel(priority, lang = getAppLanguage()) {
  return (
    PRIORITY_LABELS[lang]?.[priority] ||
    PRIORITY_LABELS.en[priority] ||
    priority
  );
}

export const JIRA_BADGE_BASE =
  "notranslate inline-flex items-center justify-center min-w-[84px] px-2.5 py-0.5 rounded text-xs font-semibold border whitespace-nowrap";

export const JIRA_PRIORITY_BADGE_BASE =
  "notranslate inline-flex items-center justify-center min-w-[84px] px-2.5 py-0.5 rounded text-xs font-semibold border whitespace-nowrap";
