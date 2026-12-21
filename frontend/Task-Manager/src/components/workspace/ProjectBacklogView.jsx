import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { LuCircleCheck, LuPlay, LuPlus, LuTrash2 } from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import IssueTypeBadge from "./IssueTypeBadge";

export default function ProjectBacklogView({
  projectId,
  tasks = [],
  canWrite = false,
  onOpenTask,
  onTasksChanged,
}) {
  const [sprints, setSprints] = useState([]);
  const [sprintName, setSprintName] = useState("");
  const [sprintGoal, setSprintGoal] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchSprints = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await axiosInstance.get(API_PATHS.PROJECTS.SPRINTS(projectId));
      setSprints(res.data?.sprints || []);
    } catch {
      setSprints([]);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSprints();
  }, [fetchSprints]);

  const handleCreateSprint = async (e) => {
    e.preventDefault();
    if (sprintName.trim().length < 2) {
      toast.error("Sprint name must be at least 2 characters");
      return;
    }
    setCreating(true);
    try {
      await axiosInstance.post(API_PATHS.PROJECTS.SPRINTS(projectId), {
        name: sprintName.trim(),
        goal: sprintGoal.trim(),
      });
      setSprintName("");
      setSprintGoal("");
      toast.success("Sprint created");
      fetchSprints();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to create sprint");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateSprintStatus = async (sprintId, status) => {
    try {
      await axiosInstance.patch(API_PATHS.SPRINTS.UPDATE(sprintId), {
        status,
        moveUnfinishedToBacklog: true,
      });
      toast.success(
        status === "active" ? "Sprint started" : "Sprint completed",
      );
      fetchSprints();
      onTasksChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update sprint");
    }
  };

  const handleDeleteSprint = async (sprintId) => {
    try {
      await axiosInstance.delete(API_PATHS.SPRINTS.DELETE(sprintId));
      toast.success("Sprint deleted");
      fetchSprints();
      onTasksChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete sprint");
    }
  };

  const handleAssignSprint = async (taskId, nextSprintId) => {
    try {
      await axiosInstance.patch(API_PATHS.TASKS.MOVE(taskId), {
        sprintId: nextSprintId || null,
      });
      onTasksChanged?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not move issue");
    }
  };

  const openSprints = sprints.filter((s) => s.status !== "completed");
  const backlogTasks = tasks.filter((t) => !t.sprintId);

  return (
    <div className="space-y-5">
      {/* Create Sprint Bar */}
      {canWrite && (
        <form
          onSubmit={handleCreateSprint}
          className="flex flex-col sm:flex-row gap-2.5 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700"
        >
          <input
            type="text"
            value={sprintName}
            onChange={(e) => setSprintName(e.target.value)}
            placeholder="New sprint name (e.g. Sprint 1)..."
            className="sm:w-56 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
          />
          <input
            type="text"
            value={sprintGoal}
            onChange={(e) => setSprintGoal(e.target.value)}
            placeholder="Sprint goal (optional)..."
            className="flex-1 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
          >
            <LuPlus className="text-base" /> Create Sprint
          </button>
        </form>
      )}

      {/* Sprints */}
      {openSprints.map((sprint) => {
        const sprintTasks = tasks.filter(
          (t) => String(t.sprintId || "") === String(sprint._id),
        );
        const totalPoints = sprintTasks.reduce(
          (sum, t) => sum + (Number(t.storyPoints) || 0),
          0,
        );

        return (
          <div
            key={sprint._id}
            className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    {sprint.name}
                  </h3>
                  <span
                    className={`text-xs font-medium capitalize px-2.5 py-0.5 rounded-full ${
                      sprint.status === "active"
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                        : "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-300"
                    }`}
                  >
                    {sprint.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {sprintTasks.length} issues · {totalPoints} pts
                  </span>
                </div>
                {sprint.goal && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {sprint.goal}
                  </p>
                )}
              </div>

              {canWrite && (
                <div className="flex items-center gap-2">
                  {sprint.status === "planned" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSprintStatus(sprint._id, "active")
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                    >
                      <LuPlay className="text-sm" /> Start Sprint
                    </button>
                  )}
                  {sprint.status === "active" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSprintStatus(sprint._id, "completed")
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                    >
                      <LuCircleCheck className="text-sm" /> Complete Sprint
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteSprint(sprint._id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                    title="Delete sprint"
                  >
                    <LuTrash2 className="text-base" />
                  </button>
                </div>
              )}
            </div>

            {sprintTasks.length === 0 ? (
              <p className="text-sm text-gray-400 py-3">
                Assign issues from the backlog below to plan this sprint.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {sprintTasks.map((task) => (
                  <div
                    key={task._id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTask(task._id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <IssueTypeBadge type={task.issueType} />
                      <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                        {task.issueKey || "—"}
                      </span>
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                        {task.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300">
                        {task.status}
                      </span>
                      {canWrite && (
                        <select
                          aria-label={`Move ${task.title} to sprint`}
                          value={sprint._id}
                          onChange={(e) =>
                            handleAssignSprint(task._id, e.target.value)
                          }
                          className="text-xs rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-2 py-1 text-gray-700 dark:text-gray-300"
                        >
                          <option value="">Backlog</option>
                          {openSprints.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Backlog */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
            Backlog ({backlogTasks.length})
          </h3>
        </div>
        {backlogTasks.length === 0 ? (
          <p className="text-sm text-gray-400 py-3">
            No issues in backlog.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-slate-700">
            {backlogTasks.map((task) => (
              <div
                key={task._id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenTask(task._id)}
                  className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                >
                  <IssueTypeBadge type={task.issueType} />
                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    {task.issueKey || "—"}
                  </span>
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                    {task.title}
                  </span>
                </button>
                {canWrite && openSprints.length > 0 && (
                  <select
                    aria-label={`Assign ${task.title} to sprint`}
                    value=""
                    onChange={(e) =>
                      handleAssignSprint(task._id, e.target.value)
                    }
                    className="text-xs rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-2 py-1 text-gray-700 dark:text-gray-300"
                  >
                    <option value="">Move to Sprint...</option>
                    {openSprints.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
