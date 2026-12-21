import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  LuCalendar,
  LuChartGantt,
  LuChevronsDown,
  LuChevronsUp,
  LuColumns3,
  LuEqual,
  LuLayers,
  LuList,
  LuListChecks,
  LuLock,
  LuPlus,
  LuSearch,
  LuSettings,
  LuTrash2,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import PageContainer from "../../components/common/PageContainer";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useWorkspace } from "../../context/workspaceContext";
import { UserContext } from "../../context/userContext";
import WorkspaceIcon from "../../components/workspace/WorkspaceIcon";
import IssueTypeBadge, {
  ISSUE_TYPES,
} from "../../components/workspace/IssueTypeBadge";
import IssueSidePeek from "../../components/workspace/IssueSidePeek";
import ProjectBacklogView from "../../components/workspace/ProjectBacklogView";
import ProjectCalendarView from "../../components/workspace/ProjectCalendarView";
import ProjectTimelineView from "../../components/workspace/ProjectTimelineView";
import {
  JIRA_BADGE_BASE,
  JIRA_PRIORITY_BADGE_BASE,
  JIRA_PRIORITY_STYLES,
  JIRA_STATUS_STYLES,
  getBoardColumnLabel,
  getPriorityLabel,
  getStatusLabel,
} from "../../utils/taskBadge";

const COLUMNS = [
  {
    key: "Pending",
    dot: "bg-amber-500",
    headerBg: "bg-amber-100/90 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200",
    colBg: "bg-amber-50/40 dark:bg-slate-900/60 border-amber-200/60 dark:border-slate-700",
    countBg: "bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200",
  },
  {
    key: "In-Progress",
    dot: "bg-blue-600",
    headerBg: "bg-blue-100/90 text-blue-900 dark:bg-blue-900/50 dark:text-blue-200",
    colBg: "bg-blue-50/40 dark:bg-slate-900/60 border-blue-200/60 dark:border-slate-700",
    countBg: "bg-blue-200/80 text-blue-900 dark:bg-blue-900/60 dark:text-blue-200",
  },
  {
    key: "Code-Review",
    dot: "bg-indigo-600",
    headerBg: "bg-indigo-100/90 text-indigo-900 dark:bg-indigo-900/50 dark:text-indigo-200",
    colBg: "bg-indigo-50/40 dark:bg-slate-900/60 border-indigo-200/60 dark:border-slate-700",
    countBg: "bg-indigo-200/80 text-indigo-900 dark:bg-indigo-900/60 dark:text-indigo-200",
  },
  {
    key: "Ready-for-QA",
    dot: "bg-purple-600",
    headerBg: "bg-purple-100/90 text-purple-900 dark:bg-purple-900/50 dark:text-purple-200",
    colBg: "bg-purple-50/40 dark:bg-slate-900/60 border-purple-200/60 dark:border-slate-700",
    countBg: "bg-purple-200/80 text-purple-900 dark:bg-purple-900/60 dark:text-purple-200",
  },
  {
    key: "Testing",
    dot: "bg-cyan-600",
    headerBg: "bg-cyan-100/90 text-cyan-900 dark:bg-cyan-900/50 dark:text-cyan-200",
    colBg: "bg-cyan-50/40 dark:bg-slate-900/60 border-cyan-200/60 dark:border-slate-700",
    countBg: "bg-cyan-200/80 text-cyan-900 dark:bg-cyan-900/60 dark:text-cyan-200",
  },
  {
    key: "Completed",
    dot: "bg-emerald-600",
    headerBg: "bg-emerald-100/90 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200",
    colBg: "bg-emerald-50/40 dark:bg-slate-900/60 border-emerald-200/60 dark:border-slate-700",
    countBg: "bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200",
  },
];

const JIRA_PRIORITY_META = {
  High: {
    Icon: LuChevronsUp,
    stripe: "border-l-[#DE350B]",
    badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
  Medium: {
    Icon: LuEqual,
    stripe: "border-l-[#FF991F]",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  Low: {
    Icon: LuChevronsDown,
    stripe: "border-l-[#00875A]",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
};

const LABEL_PALETTE = [
  "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
];

const getLabelColor = (label = "") => {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) % LABEL_PALETTE.length;
  }
  return LABEL_PALETTE[Math.abs(hash)];
};

const getInitials = (userObj) => {
  const name = userObj?.username || userObj?.name || userObj?.email || "";
  return name.slice(0, 2).toUpperCase() || "?";
};

function KanbanCard({ task, canWrite, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task._id,
      disabled: !canWrite,
      data: { status: task.status },
    });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  const totalChecklist = task.todoChecklist?.length || 0;
  const doneChecklist = task.completedTodoCount || 0;
  const firstAssignee = Array.isArray(task.assignedTo)
    ? task.assignedTo[0]
    : null;
  const priorityMeta =
    JIRA_PRIORITY_META[task.priority] || JIRA_PRIORITY_META.Medium;
  const PriorityIcon = priorityMeta.Icon;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(canWrite ? { ...listeners, ...attributes } : {})}
      onClick={() => onOpen(task._id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(task._id);
        }
      }}
      className={`rounded-md bg-white dark:bg-slate-800 p-3 border border-gray-200/80 dark:border-slate-700 shadow-[0_1px_2px_rgba(9,30,66,0.08)] hover:border-gray-300 dark:hover:border-slate-600 hover:shadow-sm transition text-left select-none ${
        canWrite ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
      }`}
    >
      {/* Jira Card Title */}
      <p className="text-sm font-medium text-[#172B4D] dark:text-slate-100 leading-snug line-clamp-2">
        {task.title}
      </p>

      {/* Colorful Jira Lozenges (Blocked / Labels) */}
      {(task.isBlocked || task.labels?.length > 0) && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {task.isBlocked && (
            <span className="notranslate text-[11px] font-bold uppercase px-1.5 py-0.5 rounded-[3px] bg-red-600 text-white">
              Blocked
            </span>
          )}
          {(task.labels || []).slice(0, 3).map((lbl) => (
            <span
              key={lbl}
              className={`text-[11px] font-semibold uppercase px-1.5 py-0.5 rounded-[3px] ${getLabelColor(lbl)}`}
            >
              {lbl}
            </span>
          ))}
        </div>
      )}

      {/* Signature Jira Card Footer */}
      <div className="flex items-center justify-between gap-1.5 mt-3">
        <div className="flex items-center gap-1.5 shrink-0">
          <IssueTypeBadge type={task.issueType} />
          {task.issueKey && (
            <span className="text-xs font-semibold text-[#0052CC] dark:text-blue-400 whitespace-nowrap">
              {task.issueKey}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {totalChecklist > 0 && (
            <span
              title={`${doneChecklist}/${totalChecklist} checklist completed`}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded"
            >
              <LuListChecks className="text-sm" />
              {doneChecklist}/{totalChecklist}
            </span>
          )}
          <span
            title={`Priority: ${getPriorityLabel(task.priority)}`}
            className={`notranslate inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-semibold ${priorityMeta.badge}`}
          >
            <PriorityIcon className="text-sm" />
            {getPriorityLabel(task.priority)}
          </span>
          {typeof task.storyPoints === "number" && (
            <span
              title={`${task.storyPoints} story points`}
              className="min-w-5 h-5 px-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold inline-flex items-center justify-center"
            >
              {task.storyPoints}
            </span>
          )}
          {firstAssignee && (
            <span
              title={firstAssignee.username || firstAssignee.email}
              className="w-6 h-6 rounded-full bg-[#0052CC] text-white text-[10px] font-semibold inline-flex items-center justify-center"
            >
              {getInitials(firstAssignee)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({ col, tasks, loading, canWrite, onOpen, onQuickNew }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.key });

  return (
    <div
      ref={setNodeRef}
      className={`min-w-72 flex-1 rounded-xl border p-2.5 flex flex-col min-h-96 transition ${
        isOver
          ? "bg-blue-100/60 dark:bg-blue-900/30 border-blue-500 ring-2 ring-blue-500/30"
          : col.colBg
      }`}
    >
      {/* Colorful Jira Column Header */}
      <div className="flex items-center justify-between px-1 pt-0.5 pb-2.5">
        <span
          className={`notranslate inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${col.headerBg}`}
        >
          <span className={`w-2 h-2 rounded-full ${col.dot}`} />
          {getBoardColumnLabel(col.key)}
        </span>
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-bold leading-none ${col.countBg}`}
        >
          {tasks.length}
        </span>
      </div>

      <div className="space-y-2.5 flex-1">
        {loading ? (
          <div className="text-xs text-slate-500 px-1.5 py-2">Loading...</div>
        ) : (
          tasks.map((task) => (
            <KanbanCard
              key={task._id}
              task={task}
              canWrite={canWrite}
              onOpen={onOpen}
            />
          ))
        )}

        {canWrite && (
          <button
            type="button"
            onClick={() => onQuickNew?.(col.key)}
            className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-800 hover:text-[#0052CC] dark:hover:text-blue-400 transition"
          >
            <LuPlus className="text-sm" /> Create issue
          </button>
        )}
      </div>
    </div>
  );
}

export default function ProjectBoardPage() {
  const { workspaceSlug, projectKey } = useParams();
  const { user } = useContext(UserContext) || {};
  const { workspaces, selectWorkspace, refreshWorkspaces } = useWorkspace();

  const [activeTab, setActiveTab] = useState("board");
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState("Medium");
  const [quickType, setQuickType] = useState("Task");
  const [creating, setCreating] = useState(false);
  const [peekTaskId, setPeekTaskId] = useState(null);
  const [draggingTaskId, setDraggingTaskId] = useState(null);

  // Quick filters
  const [searchText, setSearchText] = useState("");
  const [quickFilter, setQuickFilter] = useState("all");

  // Settings tab state
  const [projectMembers, setProjectMembers] = useState([]);
  const [wsMembers, setWsMembers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState("member");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  useEffect(() => {
    if (workspaceSlug) selectWorkspace(workspaceSlug);
  }, [workspaceSlug, selectWorkspace]);

  const workspace = useMemo(
    () => workspaces.find((w) => w.slug === workspaceSlug) || null,
    [workspaces, workspaceSlug],
  );

  const project = useMemo(
    () =>
      workspace?.projects?.find(
        (p) => p.key?.toUpperCase() === projectKey?.toUpperCase(),
      ) || null,
    [workspace, projectKey],
  );

  const canWrite = project?.myRole === "admin" || project?.myRole === "member";
  const canAdmin = project?.myRole === "admin";

  const fetchTasks = useCallback(async () => {
    if (!project?._id) return;
    setLoadingTasks(true);
    try {
      const response = await axiosInstance.get(API_PATHS.TASKS.GET_ALL_TASKS, {
        params: { projectId: project._id, limit: "all" },
      });
      setTasks(response.data?.tasks || []);
    } catch {
      setTasks([]);
    } finally {
      setLoadingTasks(false);
    }
  }, [project?._id]);

  const fetchMembers = useCallback(async () => {
    if (!project?._id || !workspace?._id) return;
    try {
      const [pmRes, wmRes] = await Promise.all([
        axiosInstance.get(API_PATHS.PROJECTS.MEMBERS(project._id)),
        axiosInstance.get(API_PATHS.WORKSPACES.MEMBERS(workspace._id)),
      ]);
      setProjectMembers(pmRes.data?.members || []);
      setWsMembers(wmRes.data?.members || []);
    } catch {
      // ignore
    }
  }, [project?._id, workspace?._id]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    if (activeTab === "settings") {
      fetchMembers();
    }
  }, [activeTab, fetchMembers]);

  const filteredTasks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const myId = user?._id ? String(user._id) : "";

    return tasks.filter((t) => {
      if (q) {
        const hay = `${t.issueKey || ""} ${t.title || ""} ${(t.labels || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (quickFilter === "mine" && myId) {
        const assigned = (t.assignedTo || []).some(
          (a) => String(a?._id || a) === myId,
        );
        if (!assigned) return false;
      } else if (quickFilter === "high") {
        if (t.priority !== "High") return false;
      } else if (quickFilter === "blocked") {
        if (!t.isBlocked) return false;
      } else if (quickFilter === "Bug" || quickFilter === "Story") {
        if (t.issueType !== quickFilter) return false;
      }
      return true;
    });
  }, [tasks, searchText, quickFilter, user?._id]);

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!project?._id || quickTitle.trim().length < 3) {
      toast.error("Task title must be at least 3 characters");
      return;
    }
    setCreating(true);
    try {
      await axiosInstance.post(API_PATHS.TASKS.CREATE, {
        title: quickTitle.trim(),
        priority: quickPriority,
        issueType: quickType,
        projectId: project._id,
      });
      setQuickTitle("");
      toast.success("Issue created");
      fetchTasks();
      refreshWorkspaces();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to create issue");
    } finally {
      setCreating(false);
    }
  };

  const handleMoveStatus = async (taskId, newStatus) => {
    const prevTasks = tasks;
    const targetOrder = tasks.filter((t) => t.status === newStatus).length;
    setTasks((curr) =>
      curr.map((t) =>
        t._id === taskId ? { ...t, status: newStatus, order: targetOrder } : t,
      ),
    );
    try {
      await axiosInstance.patch(API_PATHS.TASKS.MOVE(taskId), {
        status: newStatus,
        order: targetOrder,
      });
    } catch (error) {
      setTasks(prevTasks);
      toast.error(
        error?.response?.data?.message || "Could not move issue",
      );
    }
  };

  const handleDragStart = (event) => {
    setDraggingTaskId(String(event.active.id));
  };

  const handleDragEnd = (event) => {
    setDraggingTaskId(null);
    const { active, over } = event;
    if (!over || !active) return;
    const taskId = String(active.id);
    const targetStatus = String(over.id);
    const currentTask = tasks.find((t) => t._id === taskId);
    if (!currentTask || currentTask.status === targetStatus) return;
    handleMoveStatus(taskId, targetStatus);
  };

  const draggingTask = useMemo(
    () => tasks.find((t) => t._id === draggingTaskId) || null,
    [tasks, draggingTaskId],
  );

  const handleAddProjectMember = async (e) => {
    e.preventDefault();
    if (!project?._id || !selectedUserId) return;
    try {
      await axiosInstance.post(API_PATHS.PROJECTS.MEMBERS(project._id), {
        userId: selectedUserId,
        role: selectedRole,
      });
      toast.success("Project member updated");
      setSelectedUserId("");
      fetchMembers();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not add project member",
      );
    }
  };

  const handleRemoveProjectMember = async (userId) => {
    try {
      await axiosInstance.delete(
        API_PATHS.PROJECTS.MEMBER(project._id, userId),
      );
      toast.success("Member removed from project");
      fetchMembers();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not remove member");
    }
  };

  return (
    <DashboardLayout activeMenu={`project:${projectKey}`}>
      <PageContainer>
        <div className="space-y-5">
          {!project ? (
            <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-8 text-center">
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                Project not found
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Check your workspace selection or project permissions.
              </p>
            </div>
          ) : (
            <>
              {/* Project Header */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <WorkspaceIcon
                      name={project.icon}
                      type="project"
                      className="text-2xl"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                        {project.name}
                      </h1>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                        {project.key}
                      </span>
                      {project.visibility === "private" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                          <LuLock className="text-sm" /> Private
                        </span>
                      )}
                    </div>
                    {project.description && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {project.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* View Tabs */}
                <div className="flex flex-wrap items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setActiveTab("board")}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === "board"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }`}
                  >
                    <LuColumns3 className="text-base" /> Board
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("list")}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === "list"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }`}
                  >
                    <LuList className="text-base" /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("backlog")}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === "backlog"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }`}
                  >
                    <LuLayers className="text-base" /> Backlog
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("calendar")}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === "calendar"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }`}
                  >
                    <LuCalendar className="text-base" /> Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("timeline")}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      activeTab === "timeline"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }`}
                  >
                    <LuChartGantt className="text-base" /> Timeline
                  </button>
                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("settings")}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                        activeTab === "settings"
                          ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                      }`}
                    >
                      <LuSettings className="text-base" /> Settings
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Create + Quick Filters */}
              {activeTab !== "settings" && (
                <div className="space-y-3">
                  {canWrite && (
                    <form
                      onSubmit={handleQuickCreate}
                      className="flex flex-col sm:flex-row gap-2.5 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700"
                    >
                      <select
                        aria-label="Issue type"
                        value={quickType}
                        onChange={(e) => setQuickType(e.target.value)}
                        className="rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3 py-2 text-sm text-gray-800 dark:text-gray-200"
                      >
                        {ISSUE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder={`Quick add issue to ${project.key}...`}
                        className="flex-1 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <select
                        aria-label="Issue priority"
                        value={quickPriority}
                        onChange={(e) => setQuickPriority(e.target.value)}
                        className="rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-800 dark:text-gray-200"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                      <button
                        type="submit"
                        disabled={creating}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
                      >
                        <LuPlus className="text-base" />{" "}
                        {creating ? "Adding..." : "Add Issue"}
                      </button>
                    </form>
                  )}

                  {/* Quick Filters Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative w-full sm:w-72">
                      <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base" />
                      <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Filter by key, title, label..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { key: "all", label: "All" },
                        { key: "mine", label: "My Issues" },
                        { key: "high", label: "High Priority" },
                        { key: "blocked", label: "Blocked" },
                        { key: "Bug", label: "Bugs" },
                        { key: "Story", label: "Stories" },
                      ].map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setQuickFilter(f.key)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                            quickFilter === f.key
                              ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                              : "bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* BOARD VIEW (Drag & Drop Kanban) */}
              {activeTab === "board" && (
                <DndContext
                  sensors={sensors}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDragCancel={() => setDraggingTaskId(null)}
                >
                  <div className="flex gap-4 overflow-x-auto pb-4 thin-scrollbar">
                    {COLUMNS.map((col) => (
                      <KanbanColumn
                        key={col.key}
                        col={col}
                        tasks={filteredTasks.filter(
                          (t) => t.status === col.key,
                        )}
                        loading={loadingTasks}
                        canWrite={canWrite}
                        onOpen={setPeekTaskId}
                        onQuickNew={async (statusKey) => {
                          if (!project?._id) return;
                          try {
                            const res = await axiosInstance.post(
                              API_PATHS.TASKS.CREATE,
                              {
                                title: "Untitled issue",
                                priority: "Medium",
                                issueType: "Task",
                                projectId: project._id,
                              },
                            );
                            const created = res.data?.task;
                            if (created && statusKey !== "Pending") {
                              await axiosInstance.patch(
                                API_PATHS.TASKS.MOVE(created._id),
                                { status: statusKey },
                              );
                            }
                            await fetchTasks();
                            if (created?._id) setPeekTaskId(created._id);
                          } catch {
                            toast.error("Failed to create issue");
                          }
                        }}
                      />
                    ))}
                  </div>
                  <DragOverlay>
                    {draggingTask ? (
                      <div className="rounded-md bg-white dark:bg-slate-800 border border-blue-500 p-3 shadow-xl rotate-1 opacity-95 w-68">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                          {draggingTask.title}
                        </p>
                        <div className="flex items-center gap-1.5 mt-2.5">
                          <IssueTypeBadge type={draggingTask.issueType} />
                          {draggingTask.issueKey && (
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {draggingTask.issueKey}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </DragOverlay>
                </DndContext>
              )}

              {/* LIST VIEW */}
              {activeTab === "list" && (
                <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-gray-50 dark:bg-slate-900/60 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="px-5 py-3.5">Key</th>
                        <th className="px-5 py-3.5">Issue</th>
                        <th className="px-5 py-3.5">Type</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Priority</th>
                        <th className="px-5 py-3.5">Assignees</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                      {filteredTasks.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-8 text-center text-gray-400"
                          >
                            No matching issues in this project.
                          </td>
                        </tr>
                      ) : (
                        filteredTasks.map((task) => (
                          <tr
                            key={task._id}
                            onClick={() => setPeekTaskId(task._id)}
                            className="hover:bg-gray-50 dark:hover:bg-slate-700/40 cursor-pointer transition"
                          >
                            <td className="px-5 py-3.5 text-sm font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                              {task.issueKey || "—"}
                            </td>
                            <td className="px-5 py-3.5 font-medium text-gray-800 dark:text-gray-100">
                              {task.title}
                            </td>
                            <td className="px-5 py-3.5">
                              <IssueTypeBadge
                                type={task.issueType}
                                showLabel
                              />
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`${JIRA_BADGE_BASE} ${
                                  JIRA_STATUS_STYLES[task.status] || ""
                                }`}
                              >
                                {getStatusLabel(task.status)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`${JIRA_PRIORITY_BADGE_BASE} ${
                                  JIRA_PRIORITY_STYLES[task.priority] ||
                                  JIRA_PRIORITY_STYLES.Medium
                                }`}
                              >
                                {getPriorityLabel(task.priority)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-sm text-gray-500 dark:text-gray-400">
                              {(task.assignedTo || [])
                                .map((u) => u.username || u.email)
                                .join(", ") || "Unassigned"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* BACKLOG / SPRINTS VIEW */}
              {activeTab === "backlog" && (
                <ProjectBacklogView
                  projectId={project._id}
                  tasks={filteredTasks}
                  canWrite={canWrite}
                  onOpenTask={setPeekTaskId}
                  onTasksChanged={fetchTasks}
                />
              )}

              {/* CALENDAR VIEW */}
              {activeTab === "calendar" && (
                <ProjectCalendarView
                  tasks={filteredTasks}
                  onOpenTask={setPeekTaskId}
                />
              )}

              {/* TIMELINE VIEW */}
              {activeTab === "timeline" && (
                <ProjectTimelineView
                  tasks={filteredTasks}
                  onOpenTask={setPeekTaskId}
                />
              )}

              {/* SETTINGS VIEW */}
              {activeTab === "settings" && canAdmin && (
                <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 space-y-4">
                  <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    Project Members ({projectMembers.length})
                  </h2>

                  <form
                    onSubmit={handleAddProjectMember}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                      required
                    >
                      <option value="">Select workspace member...</option>
                      {wsMembers.map((m) => (
                        <option key={m.user._id} value={m.user._id}>
                          {m.user.username} ({m.user.email})
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                    >
                      <option value="admin">Project Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer (Read-only)</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                    >
                      Save Member
                    </button>
                  </form>

                  <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    {projectMembers.map((pm) => (
                      <div
                        key={pm._id}
                        className="py-3 flex items-center justify-between text-sm"
                      >
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-gray-100">
                            {pm.user?.username}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {pm.user?.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium capitalize px-3 py-1 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-200">
                            {pm.role}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveProjectMember(pm.user._id)
                            }
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                            aria-label="Remove project member"
                          >
                            <LuTrash2 className="text-base" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </PageContainer>

      <IssueSidePeek
        taskId={peekTaskId}
        workspaceSlug={workspaceSlug}
        canWrite={canWrite}
        canAdmin={canAdmin}
        onClose={() => setPeekTaskId(null)}
        onUpdated={fetchTasks}
      />
    </DashboardLayout>
  );
}
