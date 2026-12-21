import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuFileText, LuSearch, LuX } from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useWorkspace } from "../../context/workspaceContext";
import WorkspaceIcon from "./WorkspaceIcon";
import IssueTypeBadge from "./IssueTypeBadge";

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { workspaces, activeWorkspace, docs, selectWorkspace } = useWorkspace();
  const [query, setQuery] = useState("");
  const [taskResults, setTaskResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setTaskResults([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setTaskResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await axiosInstance.get(API_PATHS.TASKS.SEARCH, {
          params: { q: trimmed, limit: 12 },
        });
        setTaskResults(res.data?.tasks || []);
      } catch {
        setTaskResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [open, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const matchedProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [];
    for (const ws of workspaces) {
      for (const proj of ws.projects || []) {
        if (
          !q ||
          proj.name.toLowerCase().includes(q) ||
          proj.key.toLowerCase().includes(q)
        ) {
          all.push({ ...proj, workspaceSlug: ws.slug, workspaceName: ws.name });
        }
      }
    }
    return all.slice(0, 6);
  }, [workspaces, query]);

  const matchedDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (docs || [])
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .slice(0, 6);
  }, [docs, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/45 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-200 dark:border-slate-700">
          <LuSearch className="text-lg text-gray-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues (e.g. APP-1), projects, or workspaces..."
            className="flex-1 bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            aria-label="Close search"
          >
            <LuX className="text-lg" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {/* Issues from Server Search */}
          {query.trim() && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Issues {searching ? "(searching...)" : `(${taskResults.length})`}
              </p>
              {taskResults.length === 0 && !searching ? (
                <p className="px-2 py-2 text-sm text-gray-400">
                  No matching issues found.
                </p>
              ) : (
                <div className="space-y-1">
                  {taskResults.map((task) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => {
                        const slug =
                          task.workspaceId?.slug || activeWorkspace?.slug;
                        onClose();
                        if (slug) {
                          navigate(`/w/${slug}/tasks/${task._id}`);
                        } else {
                          navigate(`/user/task-details/${task._id}`);
                        }
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-gray-100 dark:hover:bg-slate-700 transition"
                    >
                      <IssueTypeBadge type={task.issueType} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                          {task.issueKey && (
                            <span className="text-blue-600 dark:text-blue-400 font-semibold mr-2">
                              {task.issueKey}
                            </span>
                          )}
                          {task.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {task.status} · {task.priority}
                          {task.projectId?.name
                            ? ` · ${task.projectId.name}`
                            : ""}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Docs */}
          {matchedDocs.length > 0 && activeWorkspace && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Documents
              </p>
              <div className="space-y-1">
                {matchedDocs.map((doc) => (
                  <button
                    key={doc._id}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/w/${activeWorkspace.slug}/docs/${doc._id}`);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-gray-100 dark:hover:bg-slate-700 transition"
                  >
                    <LuFileText className="text-base text-blue-600 shrink-0" />
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                      {doc.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Projects */}
          {matchedProjects.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Projects
              </p>
              <div className="space-y-1">
                {matchedProjects.map((proj) => (
                  <button
                    key={proj._id}
                    type="button"
                    onClick={() => {
                      selectWorkspace(proj.workspaceSlug);
                      onClose();
                      navigate(`/w/${proj.workspaceSlug}/p/${proj.key}`);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-gray-100 dark:hover:bg-slate-700 transition"
                  >
                    <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <WorkspaceIcon
                        name={proj.icon}
                        type="project"
                        className="text-sm"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                        {proj.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {proj.key} · {proj.workspaceName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
