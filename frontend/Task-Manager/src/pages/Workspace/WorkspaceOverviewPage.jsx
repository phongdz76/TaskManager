import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  LuFolderKanban,
  LuLink,
  LuLock,
  LuPlus,
  LuSettings,
  LuUsers,
  LuArrowRight,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import PageContainer from "../../components/common/PageContainer";
import { useWorkspace } from "../../context/workspaceContext";
import CreateProjectModal from "../../components/workspace/CreateProjectModal";
import WorkspaceIcon from "../../components/workspace/WorkspaceIcon";

export default function WorkspaceOverviewPage() {
  const { workspaceSlug } = useParams();
  const navigate = useNavigate();
  const { workspaces, activeWorkspace, selectWorkspace, loading } =
    useWorkspace();
  const [showCreateProject, setShowCreateProject] = useState(false);

  useEffect(() => {
    if (workspaceSlug) {
      selectWorkspace(workspaceSlug);
    }
  }, [workspaceSlug, selectWorkspace]);

  const workspace =
    workspaces.find((w) => w.slug === workspaceSlug) || activeWorkspace;

  const canCreateProject = workspace?.myRole && workspace.myRole !== "guest";

  return (
    <DashboardLayout activeMenu="Workspace">
      <PageContainer>
        {loading && !workspace ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Loading workspace...
          </div>
        ) : !workspace ? (
          <div className="rounded-2xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] p-8 text-center">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              Workspace not found
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              You may not have access to this workspace.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Workspace Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {workspace.name}
                  </h1>
                  <span className="text-xs font-medium capitalize px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                    {workspace.myRole}
                  </span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {workspace.description ||
                    `Manage projects, issues, and team members in ${workspace.name}.`}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/w/${workspace.slug}/settings`)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                >
                  <LuSettings className="text-base" />
                  Members & Settings
                </button>
                {canCreateProject && (
                  <button
                    type="button"
                    onClick={() => setShowCreateProject(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                  >
                    <LuPlus className="text-base" />
                    New Project
                  </button>
                )}
              </div>
            </div>

            {/* Summary Cards (matching Dashboard SummaryCard style) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Projects
                  </p>
                  <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                    {workspace.projects?.length || 0}
                  </h3>
                </div>
                <div className="p-4 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
                  <LuFolderKanban className="text-2xl" />
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Workspace Members
                  </p>
                  <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                    {workspace.memberCount || 1}
                  </h3>
                </div>
                <div className="p-4 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
                  <LuUsers className="text-2xl" />
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Workspace URL
                  </p>
                  <p className="text-base font-semibold text-gray-800 dark:text-gray-100 truncate">
                    /w/{workspace.slug}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                  <LuLink className="text-2xl" />
                </div>
              </div>
            </div>

            {/* Projects Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                  Projects
                </h2>
              </div>

              {!workspace.projects || workspace.projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800/60 p-10 text-center">
                  <p className="text-base font-semibold text-gray-800 dark:text-gray-100">
                    No projects yet in {workspace.name}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Create your first project to organize issues on a board and
                    manage team access.
                  </p>
                  {canCreateProject && (
                    <button
                      type="button"
                      onClick={() => setShowCreateProject(true)}
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                    >
                      <LuPlus className="text-base" /> Create Project
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {workspace.projects.map((project) => (
                    <button
                      key={project._id}
                      type="button"
                      onClick={() =>
                        navigate(`/w/${workspace.slug}/p/${project.key}`)
                      }
                      className="group text-left rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-lg transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <WorkspaceIcon
                              name={project.icon}
                              type="project"
                              className="text-xl"
                            />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                              {project.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300">
                                {project.key}
                              </span>
                              {project.visibility === "private" && (
                                <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                                  <LuLock className="text-xs" /> Private
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <LuArrowRight className="text-lg text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-3 line-clamp-2 min-h-10">
                        {project.description || "No description provided."}
                      </p>
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-slate-700 text-sm text-gray-500 dark:text-gray-400">
                        <span className="capitalize">
                          Role: {project.myRole || "member"}
                        </span>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          {project.taskCount ?? 0} tasks
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </PageContainer>

      <CreateProjectModal
        open={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        workspaceId={workspace?._id}
        onCreated={(project) => {
          if (workspace?.slug && project?.key) {
            navigate(`/w/${workspace.slug}/p/${project.key}`);
          }
        }}
      />
    </DashboardLayout>
  );
}
