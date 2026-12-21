import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import moment from "moment";
import toast from "react-hot-toast";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaExternalLinkAlt,
  FaListUl,
  FaPaperclip,
  FaSpinner,
  FaTasks,
  FaUser,
} from "react-icons/fa";
import DashboardLayout from "../layouts/DashboardLayout";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import PageContainer from "../common/PageContainer";
import TaskDiscussionPanel from "../chat/TaskDiscussionPanel";
import { RichDescriptionRenderer } from "../common/RichDescriptionEditor";
import { LuCheck } from "react-icons/lu";
import {
  JIRA_PRIORITY_BADGE_BASE,
  JIRA_PRIORITY_STYLES,
  JIRA_STATUS_STYLES,
  getPriorityLabel,
  getStatusLabel,
} from "../../utils/taskBadge";

const isImageUrl = (url) => {
  if (!url) return false;
  if (/\.(jpeg|jpg|gif|png|webp|svg|avif)(\?.*)?$/i.test(url)) return true;
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload")) return true;
  return false;
};

const STATUS_STYLES = {
  Pending: "bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500 border-yellow-200 dark:border-yellow-700/50",
  "In-Progress": "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-700/50",
  Completed: "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700/50",
};

const PRIORITY_STYLES = {
  Low: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-700/50",
  Medium: "bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-700/50",
  High: "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700/50",
};

const normalizeChecklist = (checklist) => {
  if (!Array.isArray(checklist)) return [];

  return checklist
    .filter((item) => item && typeof item.text === "string")
    .map((item) => ({
      text: item.text,
      completed: Boolean(item.completed),
    }));
};

const formatTaskDate = (dateValue) => {
  if (!dateValue) return "Not set";
  return moment(dateValue).format("MMM DD, YYYY");
};

const normalizeAttachments = (attachments) => {
  if (!Array.isArray(attachments)) return [];

  return attachments
    .filter((item) => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
};

const resolveAttachmentHref = (value) => {
  const trimmedValue = value?.trim();
  if (!trimmedValue) return null;

  const candidate = /^https?:\/\//i.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;

  try {
    const parsedUrl = new URL(candidate);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) return null;
    return parsedUrl.toString();
  } catch {
    return null;
  }
};

const getStatusBasedProgress = (status, progress) => {
  const rawProgress =
    typeof progress === "number" ? Math.max(0, Math.min(100, progress)) : 0;

  if (status === "Completed") return 100;
  if (status === "Pending") return 0;
  if (status === "In-Progress") {
    return rawProgress > 0 ? Math.min(rawProgress, 99) : 50;
  }

  return rawProgress;
};

const getAttachmentLabel = (value, index) => {
  const href = resolveAttachmentHref(value);
  if (!href) return `Attachment ${index + 1}`;

  try {
    const parsedUrl = new URL(href);
    const fileName = parsedUrl.pathname.split("/").filter(Boolean).pop();
    if (fileName) return decodeURIComponent(fileName);
    return parsedUrl.hostname;
  } catch {
    return `Attachment ${index + 1}`;
  }
};

export default function TaskDetailsPage({
  activeMenu = "My Tasks",
  backPath = "/user/my-tasks",
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [task, setTask] = useState(null);
  const [checklistDraft, setChecklistDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [savingChecklist, setSavingChecklist] = useState(false);

  const fetchTaskDetails = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(
        API_PATHS.TASKS.GET_TASK_BY_ID(id),
      );
      const fetchedTask = response?.data;

      setTask(fetchedTask);
      setChecklistDraft(normalizeChecklist(fetchedTask?.todoChecklist));
    } catch (error) {
      console.error("Failed to fetch task details", error);
      toast.error(
        error?.response?.data?.message || "Failed to load task details",
      );
      setTask(null);
      setChecklistDraft([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    fetchTaskDetails();
  }, [id]);

  const baseChecklist = useMemo(
    () => normalizeChecklist(task?.todoChecklist),
    [task],
  );

  const attachmentLinks = useMemo(() => {
    return normalizeAttachments(task?.attachments).map((link, index) => ({
      raw: link,
      href: resolveAttachmentHref(link),
      label: getAttachmentLabel(link, index),
    }));
  }, [task]);

  const checklistProgress = useMemo(() => {
    const total = checklistDraft.length;
    const completed = checklistDraft.filter((item) => item.completed).length;
    const progress =
      total > 0
        ? Math.round((completed / total) * 100)
        : getStatusBasedProgress(task?.status, task?.progress);

    return { total, completed, progress };
  }, [checklistDraft, task]);

  const hasChecklistChanges = useMemo(() => {
    return JSON.stringify(checklistDraft) !== JSON.stringify(baseChecklist);
  }, [checklistDraft, baseChecklist]);

  const handleToggleChecklistItem = (index) => {
    setChecklistDraft((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, completed: !item.completed } : item,
      ),
    );
  };

  const handleSaveChecklist = async () => {
    if (!task?._id || !hasChecklistChanges || savingChecklist) return;

    setSavingChecklist(true);
    try {
      const response = await axiosInstance.put(
        API_PATHS.TASKS.UPDATE_CHECKLIST(task._id),
        {
          todoChecklist: checklistDraft,
        },
      );

      const updatedTask = response?.data?.task;
      setTask(updatedTask);
      setChecklistDraft(normalizeChecklist(updatedTask?.todoChecklist));
      toast.success("Checklist updated successfully");
    } catch (error) {
      console.error("Failed to update checklist", error);
      toast.error(
        error?.response?.data?.message || "Failed to update checklist",
      );
    } finally {
      setSavingChecklist(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!task?._id || task.status === newStatus || updatingStatus) return;

    setUpdatingStatus(true);
    try {
      const response = await axiosInstance.put(
        API_PATHS.TASKS.UPDATE_STATUS(task._id),
        {
          status: newStatus,
        },
      );

      const updatedTask = response?.data?.task;
      setTask(updatedTask);
      setChecklistDraft(normalizeChecklist(updatedTask?.todoChecklist));
      toast.success(`Status changed to ${newStatus}`);
    } catch (error) {
      console.error("Failed to update task status", error);
      toast.error(error?.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <DashboardLayout activeMenu={activeMenu}>
      <PageContainer>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(backPath)}
              className="p-3 text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/50 rounded-xl transition-colors shrink-0"
              title="Back"
            >
              <FaArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Task Details</h1>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                View full task info and manage checklist progress.
              </p>
            </div>
          </div>

          <button
            onClick={fetchTaskDetails}
            disabled={loading}
            className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shadow-sm flex items-center disabled:opacity-60"
          >
            <FaSpinner className={`mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center">
            <FaSpinner className="animate-spin text-blue-500" size={32} />
            <p className="mt-3 text-gray-500 dark:text-gray-400 font-medium">
              Loading task details...
            </p>
          </div>
        ) : !task ? (
          <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl p-8 text-center shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            <p className="text-gray-600 dark:text-gray-300 font-medium">
              Task not found or you do not have access.
            </p>
            <button
              onClick={() => navigate(backPath)}
              className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors"
            >
              Go Back
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <FaTasks className="text-blue-600 dark:text-blue-400" />
                  Task Information
                </h3>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                      Title
                    </p>
                    <p className="text-lg font-semibold text-gray-800 dark:text-gray-100 mt-1">
                      {task.title || "Untitled task"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-1.5">
                      Description
                    </p>
                    <RichDescriptionRenderer
                      content={task.description}
                      emptyText="No description provided."
                    />
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                      Attachments
                    </p>
                    {attachmentLinks.length > 0 ? (
                      <div className="mt-2 space-y-4">
                        {attachmentLinks.map((attachment, index) => {
                          const isImage = isImageUrl(attachment.href);
                          return (
                            <div key={`${attachment.raw}-${index}`}>
                              {isImage ? (
                                <a
                                  href={attachment.href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block rounded-xl overflow-hidden border border-gray-100 dark:border-slate-700 hover:opacity-90 transition"
                                >
                                  <img
                                    src={attachment.href}
                                    alt="attachment"
                                    className="max-h-48 rounded-lg object-contain bg-gray-100 dark:bg-slate-800"
                                  />
                                </a>
                              ) : (
                                <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 px-3 py-2">
                                  <div className="min-w-0 flex items-center gap-2">
                                    <FaPaperclip className="text-indigo-500 shrink-0" />
                                    {attachment.href ? (
                                      <a
                                        href={attachment.href}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-sm text-blue-600 hover:text-blue-700 hover:underline truncate"
                                        title={attachment.raw}
                                      >
                                        {attachment.label}
                                      </a>
                                    ) : (
                                      <span
                                        className="text-sm text-gray-700 dark:text-gray-300 truncate"
                                        title={attachment.raw}
                                      >
                                        {attachment.raw}
                                      </span>
                                    )}
                                  </div>
                                  {attachment.href && (
                                    <FaExternalLinkAlt className="text-gray-400 text-xs shrink-0" />
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 mt-1">
                        No attachments added.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <FaListUl className="text-indigo-600 dark:text-indigo-400" />
                  Checklist
                </h3>

                {checklistDraft.length > 0 ? (
                  <>
                    <div className="space-y-2">
                      {checklistDraft.map((item, index) => (
                        <label
                          key={`${item.text}-${index}`}
                          className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                            item.completed
                              ? "bg-gray-50/80 dark:bg-slate-900/40 border-gray-100 dark:border-slate-700/70"
                              : "bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-900/50 hover:bg-blue-50/30 dark:hover:bg-blue-900/20"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => handleToggleChecklistItem(index)}
                            className="sr-only"
                          />
                          <span
                            className={`mt-0.5 w-4.5 h-4.5 rounded flex items-center justify-center border transition shrink-0 ${
                              item.completed
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-gray-300 dark:border-slate-500 bg-white dark:bg-slate-800"
                            }`}
                          >
                            {item.completed && (
                              <LuCheck className="text-xs stroke-[3]" />
                            )}
                          </span>
                          <span
                            className={`text-sm transition-colors ${
                              item.completed
                                ? "text-gray-400 dark:text-gray-500 line-through decoration-gray-400"
                                : "text-gray-800 dark:text-gray-100"
                            }`}
                          >
                            {item.text}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <p className="text-sm text-gray-500 font-medium">
                        {checklistProgress.completed}/{checklistProgress.total}{" "}
                        completed
                      </p>
                      <button
                        onClick={handleSaveChecklist}
                        disabled={!hasChecklistChanges || savingChecklist}
                        className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {savingChecklist ? (
                          <>
                            <FaSpinner className="animate-spin mr-2" />
                            Saving...
                          </>
                        ) : (
                          "Save Checklist"
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-gray-500">
                    This task has no checklist items. Progress is currently
                    based on task status ({checklistProgress.progress}%).
                  </p>
                )}
              </div>

              <TaskDiscussionPanel key={id} taskId={id} />
            </div>

            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">
                  Task Status
                </h3>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2">
                      Current Status
                    </p>
                    <select
                      value={task.status || "Pending"}
                      onChange={(e) => handleUpdateStatus(e.target.value)}
                      disabled={updatingStatus}
                      className={`notranslate w-full appearance-none cursor-pointer px-3 py-2 rounded text-sm font-semibold border outline-none transition-colors ${JIRA_STATUS_STYLES[task.status] || "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700"}`}
                    >
                      <option value="Pending">
                        {getStatusLabel("Pending")}
                      </option>
                      <option value="In-Progress">
                        {getStatusLabel("In-Progress")}
                      </option>
                      <option value="Completed">
                        {getStatusLabel("Completed")}
                      </option>
                    </select>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2">
                      Priority
                    </p>
                    <span
                      className={`${JIRA_PRIORITY_BADGE_BASE} ${JIRA_PRIORITY_STYLES[task.priority] || "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700"}`}
                    >
                      {getPriorityLabel(task.priority || "Medium")}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2">
                      Progress
                    </p>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${checklistProgress.progress}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2 font-medium">
                      {checklistProgress.progress}% complete
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">
                  Timeline & People
                </h3>

                <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
                  <div className="flex items-center gap-3">
                    <FaCalendarAlt className="text-blue-500" />
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Created
                      </p>
                      <p className="font-medium">
                        {formatTaskDate(task.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <FaClock className="text-orange-500" />
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Due Date
                      </p>
                      <p className="font-medium">
                        {formatTaskDate(task.dueDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FaUser className="text-indigo-500 mt-1" />
                    <div className="w-full">
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Assignees
                      </p>
                      {Array.isArray(task.assignedTo) &&
                      task.assignedTo.length > 0 ? (
                        <div className="mt-2 space-y-2">
                          {task.assignedTo.map((assignee) => {
                            const name =
                              assignee?.username ||
                              assignee?.name ||
                              assignee?.email ||
                              "Unknown";
                            return (
                              <div
                                key={assignee?._id || name}
                                className="flex items-center gap-2"
                              >
                                {assignee?.profileImageUrl ? (
                                  <img
                                    src={assignee.profileImageUrl}
                                    alt={name}
                                    referrerPolicy="no-referrer"
                                    className="w-7 h-7 rounded-full object-cover border border-gray-200 dark:border-slate-700"
                                  />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                                    {name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                                  {name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-gray-500">
                          No assignees.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <FaCheckCircle className="text-emerald-500" />
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Created By
                      </p>
                      <p className="font-medium">
                        {task?.createdBy?.username ||
                          task?.createdBy?.name ||
                          task?.createdBy?.email ||
                          "Unknown"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
