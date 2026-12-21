import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import moment from "moment";
import {
  LuCheck,
  LuClock,
  LuExternalLink,
  LuFileText,
  LuHistory,
  LuListChecks,
  LuPlus,
  LuTag,
  LuX,
} from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import IssueTypeBadge, { ISSUE_TYPES } from "./IssueTypeBadge";
import RichDescriptionEditor from "../common/RichDescriptionEditor";
import {
  ALL_WORKFLOW_STATUSES,
  getBoardColumnLabel,
} from "../../utils/taskBadge";

const formatActivityText = (act) => {
  switch (act.action) {
    case "created":
      return `created this issue`;
    case "status_changed":
      return `changed status from ${act.fromValue} to ${act.toValue}`;
    case "rejected_to_dev":
      return `returned issue from ${act.fromValue} to ${act.toValue}`;
    case "blocked_changed":
      return act.toValue ? `marked issue as Blocked` : `unblocked this issue`;
    case "priority_changed":
      return `changed priority from ${act.fromValue} to ${act.toValue}`;
    case "type_changed":
      return `changed type from ${act.fromValue} to ${act.toValue}`;
    case "title_changed":
      return `renamed title to "${act.toValue}"`;
    case "labels_changed":
      return `updated labels`;
    case "checklist_updated":
      return `updated checklist (${act.toValue || "0%"})`;
    default:
      return act.action;
  }
};

export default function IssueSidePeek({
  taskId,
  workspaceSlug,
  canWrite,
  canAdmin,
  onClose,
  onUpdated,
}) {
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [activities, setActivities] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [linkedDocs, setLinkedDocs] = useState([]);

  // Inline editable fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [acceptanceCriteria, setAcceptanceCriteria] = useState("");
  const [blockedReason, setBlockedReason] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newCheckItem, setNewCheckItem] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [res, docsRes] = await Promise.all([
        axiosInstance.get(API_PATHS.TASKS.GET_TASK_BY_ID(taskId)),
        axiosInstance
          .get(API_PATHS.DOCS.BY_TASK(taskId))
          .catch(() => ({ data: { docs: [] } })),
      ]);
      const data = res.data;
      setTask(data);
      setTitle(data.title || "");
      setDescription(data.description || "");
      setAcceptanceCriteria(data.acceptanceCriteria || "");
      setBlockedReason(data.blockedReason || "");
      setLinkedDocs(docsRes.data?.docs || []);
    } catch {
      toast.error("Failed to load issue details");
      onClose();
    } finally {
      setLoading(false);
    }
  }, [taskId, onClose]);

  const fetchActivity = useCallback(async () => {
    if (!taskId) return;
    setLoadingActivity(true);
    try {
      const res = await axiosInstance.get(API_PATHS.TASKS.ACTIVITY(taskId));
      setActivities(res.data?.activities || []);
    } catch {
      setActivities([]);
    } finally {
      setLoadingActivity(false);
    }
  }, [taskId]);

  useEffect(() => {
    if (taskId) {
      setActiveTab("details");
      fetchTask();
    }
  }, [taskId, fetchTask]);

  useEffect(() => {
    if (taskId && activeTab === "activity") {
      fetchActivity();
    }
  }, [taskId, activeTab, fetchActivity]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (taskId) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [taskId, onClose]);

  if (!taskId) return null;

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await axiosInstance.put(
        API_PATHS.TASKS.UPDATE_STATUS(taskId),
        { status: newStatus },
      );
      setTask((prev) => ({ ...prev, status: res.data.task.status }));
      onUpdated?.();
      if (activeTab === "activity") fetchActivity();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update status");
    }
  };

  const handleUpdateField = async (patch) => {
    setSaving(true);
    try {
      const res = await axiosInstance.put(API_PATHS.TASKS.UPDATE(taskId), patch);
      const updated = res.data?.updatedTask;
      if (updated) {
        setTask((prev) => ({ ...prev, ...updated }));
        onUpdated?.();
        if (activeTab === "activity") fetchActivity();
      }
      toast.success("Saved");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleAddLabel = async (e) => {
    e.preventDefault();
    const cleaned = newLabel.trim();
    if (!cleaned || !task) return;
    const nextLabels = [...new Set([...(task.labels || []), cleaned])];
    setNewLabel("");
    await handleUpdateField({ labels: nextLabels });
  };

  const handleRemoveLabel = async (labelToRemove) => {
    if (!task) return;
    const nextLabels = (task.labels || []).filter((l) => l !== labelToRemove);
    await handleUpdateField({ labels: nextLabels });
  };

  const handleToggleChecklist = async (index) => {
    if (!task || !canWrite) return;
    const nextList = (task.todoChecklist || []).map((item, i) =>
      i === index ? { text: item.text, completed: !item.completed } : { text: item.text, completed: item.completed },
    );
    try {
      const res = await axiosInstance.put(
        API_PATHS.TASKS.UPDATE_CHECKLIST(taskId),
        { todoChecklist: nextList },
      );
      if (res.data?.task) {
        setTask((prev) => ({
          ...prev,
          todoChecklist: res.data.task.todoChecklist,
          progress: res.data.task.progress,
          status: res.data.task.status,
        }));
        onUpdated?.();
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update checklist",
      );
    }
  };

  const handleAddChecklistItem = async (e) => {
    e.preventDefault();
    const text = newCheckItem.trim();
    if (!text || !task) return;
    const nextList = [
      ...(task.todoChecklist || []).map((i) => ({
        text: i.text,
        completed: i.completed,
      })),
      { text, completed: false },
    ];
    setNewCheckItem("");
    try {
      const res = await axiosInstance.put(
        API_PATHS.TASKS.UPDATE_CHECKLIST(taskId),
        { todoChecklist: nextList },
      );
      if (res.data?.task) {
        setTask((prev) => ({
          ...prev,
          todoChecklist: res.data.task.todoChecklist,
          progress: res.data.task.progress,
        }));
        onUpdated?.();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not add item");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35">
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="w-full max-w-xl bg-white dark:bg-slate-800 h-full shadow-2xl border-l border-gray-200 dark:border-slate-700 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            {task && <IssueTypeBadge type={task.issueType} />}
            <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
              {task?.issueKey || "Issue"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/w/${workspaceSlug}/tasks/${taskId}`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
            >
              <LuExternalLink className="text-base" /> Full Page
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition"
              aria-label="Close side peek"
            >
              <LuX className="text-xl" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-4 px-6 border-b border-gray-100 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`py-3 text-sm font-medium border-b-2 transition ${
              activeTab === "details"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`inline-flex items-center gap-1.5 py-3 text-sm font-medium border-b-2 transition ${
              activeTab === "activity"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            <LuHistory className="text-base" /> Activity
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-6 space-y-5">
          {loading || !task ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading issue...
            </p>
          ) : activeTab === "details" ? (
            <>
              {/* Title */}
              <div>
                <input
                  type="text"
                  value={title}
                  disabled={!canAdmin}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => {
                    if (
                      canAdmin &&
                      title.trim().length >= 3 &&
                      title.trim() !== task.title
                    ) {
                      handleUpdateField({ title: title.trim() });
                    }
                  }}
                  className="w-full text-xl font-bold text-gray-800 dark:text-gray-100 bg-transparent border border-transparent hover:border-gray-200 dark:hover:border-slate-600 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-lg px-2 py-1.5 -mx-2 focus:outline-none transition"
                />
              </div>

              {/* Unified Jira Properties Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-gray-50 dark:bg-slate-900/50 rounded-xl p-4 border border-gray-200/70 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Status
                  </label>
                  <select
                    value={task.status}
                    disabled={!canWrite}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full h-9 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 text-sm text-gray-800 dark:text-gray-100"
                  >
                    {ALL_WORKFLOW_STATUSES.map((statusKey) => (
                      <option key={statusKey} value={statusKey}>
                        {getBoardColumnLabel(statusKey)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={task.priority}
                    disabled={!canAdmin}
                    onChange={(e) =>
                      handleUpdateField({ priority: e.target.value })
                    }
                    className="w-full h-9 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 text-sm text-gray-800 dark:text-gray-100"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Type
                  </label>
                  <select
                    value={task.issueType || "Task"}
                    disabled={!canAdmin}
                    onChange={(e) =>
                      handleUpdateField({ issueType: e.target.value })
                    }
                    className="w-full h-9 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 text-sm text-gray-800 dark:text-gray-100"
                  >
                    {ISSUE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Severity
                  </label>
                  <select
                    value={task.severity || "Medium"}
                    disabled={!canAdmin}
                    onChange={(e) =>
                      handleUpdateField({ severity: e.target.value })
                    }
                    className="w-full h-9 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 text-sm text-gray-800 dark:text-gray-100"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Story Points
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canAdmin}
                    defaultValue={task.storyPoints ?? ""}
                    onBlur={(e) =>
                      handleUpdateField({
                        storyPoints:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="e.g. 3"
                    className="w-full h-9 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 text-sm text-gray-800 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Flag
                  </label>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      handleUpdateField({
                        isBlocked: !task.isBlocked,
                        blockedReason,
                      })
                    }
                    className={`w-full h-9 px-3 rounded-lg text-sm font-medium border whitespace-nowrap transition ${
                      task.isBlocked
                        ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700"
                        : "bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-600 hover:border-red-400"
                    }`}
                  >
                    {task.isBlocked ? "Blocked" : "Mark Blocked"}
                  </button>
                </div>
              </div>

              {task.isBlocked && (
                <div className="rounded-xl bg-red-50/70 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 p-3.5 space-y-2">
                  <label className="block text-xs font-semibold text-red-700 dark:text-red-300">
                    Blocked Reason
                  </label>
                  <input
                    type="text"
                    disabled={!canWrite}
                    value={blockedReason}
                    onChange={(e) => setBlockedReason(e.target.value)}
                    onBlur={() =>
                      handleUpdateField({ blockedReason: blockedReason.trim() })
                    }
                    placeholder="Why is this issue blocked and who can unblock it?"
                    className="w-full rounded-lg border border-red-200 dark:border-red-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-gray-800 dark:text-gray-100"
                  />
                </div>
              )}

              {/* Return to Dev with Reason (Code Review / QA Reject flow) */}
              {canWrite &&
                ["Code-Review", "Ready-for-QA", "Testing"].includes(
                  task.status,
                ) && (
                  <div className="rounded-xl bg-amber-50/70 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                      Request Changes / QA Reject
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Reason to return to In Progress..."
                        className="flex-1 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-gray-800 dark:text-gray-100"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!rejectReason.trim()) {
                            toast.error("Please enter a reason");
                            return;
                          }
                          try {
                            const res = await axiosInstance.patch(
                              API_PATHS.TASKS.MOVE(taskId),
                              {
                                status: "In-Progress",
                                rejectionReason: rejectReason.trim(),
                              },
                            );
                            setTask((prev) => ({
                              ...prev,
                              status: res.data.task.status,
                              rejectionReason: res.data.task.rejectionReason,
                            }));
                            setRejectReason("");
                            onUpdated?.();
                            toast.success("Returned to In Progress");
                          } catch {
                            toast.error("Failed to return issue");
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 shrink-0"
                      >
                        Return to Dev
                      </button>
                    </div>
                  </div>
                )}

              {/* Acceptance Criteria */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Acceptance Criteria
                </label>
                <textarea
                  rows={2}
                  disabled={!canAdmin}
                  value={acceptanceCriteria}
                  onChange={(e) => setAcceptanceCriteria(e.target.value)}
                  onBlur={() => {
                    if (
                      canAdmin &&
                      acceptanceCriteria.trim() !==
                        (task.acceptanceCriteria || "")
                    ) {
                      handleUpdateField({
                        acceptanceCriteria: acceptanceCriteria.trim(),
                      });
                    }
                  }}
                  placeholder="Define clear QA acceptance criteria..."
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Description (supports Ctrl+V image paste & checkboxes) */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Description
                </label>
                <RichDescriptionEditor
                  name="description"
                  rows={4}
                  value={description}
                  disabled={!canAdmin}
                  onChange={(e) => setDescription(e.target.value)}
                  onBlur={() => {
                    if (
                      canAdmin &&
                      description.trim() !== (task.description || "")
                    ) {
                      handleUpdateField({ description: description.trim() });
                    }
                  }}
                  placeholder="Describe this issue... Paste screenshots (Ctrl+V) or add - [ ] checkboxes"
                />
                {saving && (
                  <p className="text-xs text-blue-600 mt-1">Saving...</p>
                )}
              </div>

              {/* Labels */}
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  <LuTag className="text-base" /> Labels
                </div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {(task.labels || []).map((lbl) => (
                    <span
                      key={lbl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                    >
                      {lbl}
                      {canAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLabel(lbl)}
                          className="hover:text-red-500"
                          aria-label={`Remove label ${lbl}`}
                        >
                          <LuX className="text-xs" />
                        </button>
                      )}
                    </span>
                  ))}
                  {(!task.labels || task.labels.length === 0) && (
                    <span className="text-sm text-gray-400">No labels</span>
                  )}
                </div>
                {canAdmin && (
                  <form onSubmit={handleAddLabel} className="flex gap-2">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="Add label (e.g. frontend, urgent)..."
                      className="flex-1 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-gray-800 dark:text-gray-100"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-600"
                    >
                      Add
                    </button>
                  </form>
                )}
              </div>

              {/* Checklist (Decoupled from Workflow Status) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200">
                    <LuListChecks className="text-base" /> Checklist
                  </div>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {task.progress || 0}%
                  </span>
                </div>

                <div className="space-y-2 mb-3">
                  {(task.todoChecklist || []).map((item, idx) => (
                    <button
                      key={`${item._id || idx}`}
                      type="button"
                      disabled={!canWrite}
                      onClick={() => handleToggleChecklist(idx)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700 text-left text-sm hover:border-blue-300 transition"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          item.completed
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-gray-300 dark:border-slate-500"
                        }`}
                      >
                        {item.completed && <LuCheck className="text-xs" />}
                      </span>
                      <span
                        className={
                          item.completed
                            ? "line-through text-gray-400"
                            : "text-gray-800 dark:text-gray-100"
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>

                {canWrite && (
                  <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                    <input
                      type="text"
                      value={newCheckItem}
                      onChange={(e) => setNewCheckItem(e.target.value)}
                      placeholder="Add checklist item..."
                      className="flex-1 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-gray-800 dark:text-gray-100"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <LuPlus className="text-base" /> Add
                    </button>
                  </form>
                )}
              </div>

              {/* Linked Docs (Two-Way Issue <-> Docs) */}
              {linkedDocs.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                    <LuFileText className="text-base text-blue-600" /> Linked
                    Documents ({linkedDocs.length})
                  </div>
                  <div className="space-y-1.5">
                    {linkedDocs.map((d) => (
                      <button
                        key={d._id}
                        type="button"
                        onClick={() => {
                          const slug =
                            d.workspaceId?.slug || workspaceSlug;
                          onClose();
                          navigate(`/w/${slug}/docs/${d._id}`);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700 text-left text-sm text-gray-800 dark:text-gray-100 hover:border-blue-400 transition"
                      >
                        <LuFileText className="text-base text-blue-600 shrink-0" />
                        <span className="truncate flex-1 font-medium">
                          {d.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Activity History Tab */
            <div className="space-y-3">
              {loadingActivity ? (
                <p className="text-sm text-gray-500">Loading activity...</p>
              ) : activities.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">
                  No activity recorded yet.
                </p>
              ) : (
                activities.map((act) => (
                  <div
                    key={act._id}
                    className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700"
                  >
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 shrink-0">
                      <LuClock className="text-sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-800 dark:text-gray-100">
                        <span className="font-semibold">
                          {act.actorId?.username || "Someone"}
                        </span>{" "}
                        {formatActivityText(act)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {moment(act.createdAt).fromNow()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
