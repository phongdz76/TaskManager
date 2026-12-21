import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuArrowRight, LuLock, LuPlus } from "react-icons/lu";
import { useWorkspace } from "../../context/workspaceContext";
import WorkspaceIcon from "./WorkspaceIcon";
import CreateProjectModal from "./CreateProjectModal";

export default function RecentProjectsSection() {
  const navigate = useNavigate();
  const { activeWorkspace, projects } = useWorkspace();
  const [showCreateProject, setShowCreateProject] = useState(false);

  if (!activeWorkspace) return null;

  const canCreateProject = activeWorkspace.myRole !== "guest";

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 mt-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
            <WorkspaceIcon
              name={
                activeWorkspace.icon === "rocket"
                  ? "building"
                  : activeWorkspace.icon
              }
              type="workspace"
              className="text-lg"
            />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              Your Projects
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {activeWorkspace.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/w/${activeWorkspace.slug}`)}
            className="px-3.5 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
          >
            Open Workspace
          </button>
          {canCreateProject && (
            <button
              type="button"
              onClick={() => setShowCreateProject(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              <LuPlus className="text-base" /> New Project
            </button>
          )}
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 dark:border-slate-600 p-6 text-center">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
            No projects yet in {activeWorkspace.name}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Create a project to organize tasks on a Kanban board and collaborate
            with your team.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.slice(0, 6).map((project) => (
            <button
              key={project._id}
              type="button"
              onClick={() =>
                navigate(`/w/${activeWorkspace.slug}/p/${project.key}`)
              }
              className="group text-left rounded-xl bg-gray-50/70 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700 p-4 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <WorkspaceIcon
                      name={project.icon}
                      type="project"
                      className="text-base"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {project.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {project.key}
                      </span>
                      {project.visibility === "private" && (
                        <LuLock className="text-xs text-amber-500" />
                      )}
                    </div>
                  </div>
                </div>
                <LuArrowRight className="text-base text-gray-400 group-hover:text-blue-600 shrink-0 transition" />
              </div>
            </button>
          ))}
        </div>
      )}

      <CreateProjectModal
        open={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        workspaceId={activeWorkspace._id}
        onCreated={(project) => {
          if (activeWorkspace.slug && project?.key) {
            navigate(`/w/${activeWorkspace.slug}/p/${project.key}`);
          }
        }}
      />
    </div>
  );
}
