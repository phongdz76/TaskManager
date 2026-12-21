import React, { useContext, useEffect, useState } from "react";
import { FaUser } from "react-icons/fa";
import {
  LuChevronDown,
  LuFilePlus,
  LuFileText,
  LuFolderPlus,
  LuLock,
  LuPlus,
  LuSettings,
  LuTrash2,
} from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../../context/userContext";
import { useWorkspace } from "../../context/workspaceContext";
import { ADMIN_SIDE_MENU_DATA, USER_SIDE_MENU_DATA } from "../../utils/data";
import useChat from "../../hooks/useChat";
import CreateWorkspaceModal from "../workspace/CreateWorkspaceModal";
import CreateProjectModal from "../workspace/CreateProjectModal";
import WorkspaceIcon from "../workspace/WorkspaceIcon";

export default function SideMenu({ activeMenu }) {
  const { user, clearUser } = useContext(UserContext);
  const {
    workspaces,
    activeWorkspace,
    projects,
    docs,
    selectWorkspace,
    createDoc,
  } = useWorkspace();
  const chat = useChat();
  const [sideMenuData, setSideMenuData] = useState([]);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const navigate = useNavigate();

  const avatarUrl =
    user?.profileImageUrl?.trim?.() || user?.avatar?.trim?.() || "";

  const handleLogout = () => {
    clearUser();
    navigate("/login");
  };

  const handleClick = (route) => {
    if (route === "/logout") {
      handleLogout();
      return;
    }
    navigate(route);
  };

  useEffect(() => {
    if (user?.role === "admin") {
      setSideMenuData(ADMIN_SIDE_MENU_DATA);
    } else {
      setSideMenuData(USER_SIDE_MENU_DATA);
    }
  }, [user]);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarUrl]);

  const handleSwitchWorkspace = (ws) => {
    selectWorkspace(ws.slug);
    setSwitcherOpen(false);
    navigate(`/w/${ws.slug}`);
  };

  return (
    <div className="w-64 h-[calc(100vh-61px)] overflow-y-auto no-scrollbar bg-white dark:bg-slate-800 border-r border-gray-200/50 dark:border-slate-700 sticky top-15.25 p-3 transition-colors duration-300 flex flex-col">
      {/* Workspace Switcher */}
      {activeWorkspace && (
        <div className="relative mb-3 pb-3 border-b border-gray-200/50 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            title={activeWorkspace.name}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-gray-50 dark:bg-slate-700/60 hover:bg-gray-100 dark:hover:bg-slate-700 transition text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                <WorkspaceIcon
                  name={activeWorkspace.icon === "rocket" ? "building" : activeWorkspace.icon}
                  type="workspace"
                  className="text-lg"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-5 text-gray-950 dark:text-gray-100 truncate">
                  {activeWorkspace.name}
                </p>
                <p className="text-xs font-normal leading-4 capitalize text-gray-500 dark:text-gray-400 truncate">
                  {activeWorkspace.myRole || "member"}
                </p>
              </div>
            </div>
            <LuChevronDown className="text-base text-gray-500 dark:text-gray-400 shrink-0" />
          </button>

          {switcherOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 shadow-lg p-2 space-y-1">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Workspaces
              </p>
              {workspaces.map((ws) => (
                <button
                  key={ws._id}
                  type="button"
                  onClick={() => handleSwitchWorkspace(ws)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition ${
                    ws._id === activeWorkspace._id
                      ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium"
                      : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700"
                  }`}
                >
                  <WorkspaceIcon
                    name={ws.icon}
                    type="workspace"
                    className="text-base shrink-0"
                  />
                  <span className="truncate flex-1">{ws.name}</span>
                </button>
              ))}
              <div className="border-t border-gray-100 dark:border-slate-700 pt-1.5 mt-1.5 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    navigate(`/w/${activeWorkspace.slug}/settings`);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                >
                  <LuSettings className="text-base shrink-0" />
                  <span>Workspace Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    setShowCreateWorkspace(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-50 dark:hover:bg-blue-900/30"
                >
                  <LuPlus className="text-base shrink-0" />
                  <span>New Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Summary (matches original SideMenu typography) */}
      <div className="flex flex-col items-center justify-center mb-5 pt-2">
        <div className="relative">
          {avatarUrl && !avatarLoadError ? (
            <img
              src={avatarUrl}
              alt="Profile Image"
              referrerPolicy="no-referrer"
              className="w-20 h-20 bg-slate-200 rounded-full object-cover"
              onError={() => setAvatarLoadError(true)}
            />
          ) : (
            <div className="w-20 h-20 rounded-full border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-slate-700 flex items-center justify-center">
              <FaUser className="text-3xl text-gray-500 dark:text-gray-400" />
            </div>
          )}
        </div>

        {user?.role === "admin" && (
          <div className="text-[10px] font-medium text-white bg-blue-600 px-3 py-0.5 rounded mt-1">
            Admin
          </div>
        )}

        <h5 className="text-gray-950 dark:text-gray-100 font-medium leading-6 mt-3 text-base">
          {user?.name || user?.username || "N/A"}
        </h5>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-full px-2">
          {user?.email || ""}
        </p>
      </div>

      {/* Projects Section */}
      {activeWorkspace && (
        <div className="mb-3 pb-3 border-b border-gray-200/60 dark:border-slate-700">
          <div className="flex items-center justify-between px-4 mb-1.5">
            <button
              type="button"
              onClick={() => navigate(`/w/${activeWorkspace.slug}`)}
              className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              Projects
            </button>
            {activeWorkspace.myRole !== "guest" && (
              <button
                type="button"
                onClick={() => setShowCreateProject(true)}
                className="p-1 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition"
                title="Create Project"
                aria-label="Create Project"
              >
                <LuFolderPlus className="text-lg" />
              </button>
            )}
          </div>

          {projects.length === 0 ? (
            <button
              type="button"
              onClick={() => setShowCreateProject(true)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-left text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            >
              <LuPlus className="text-lg shrink-0" />
              <span className="truncate">Create first project</span>
            </button>
          ) : (
            <div className="space-y-0.5">
              {projects.map((project) => {
                const isActive = activeMenu === `project:${project.key}`;
                return (
                  <button
                    key={project._id}
                    type="button"
                    onClick={() =>
                      navigate(`/w/${activeWorkspace.slug}/p/${project.key}`)
                    }
                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-left transition ${
                      isActive
                        ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-medium"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    <WorkspaceIcon
                      name={project.icon}
                      type="project"
                      className="text-lg shrink-0"
                    />
                    <span className="truncate flex-1">{project.name}</span>
                    {project.visibility === "private" && (
                      <LuLock className="text-xs opacity-70 shrink-0" />
                    )}
                    <span className="text-xs font-medium opacity-70 shrink-0">
                      {project.key}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Docs / Wiki Tree Section */}
      {activeWorkspace && (
        <div className="mb-3 pb-3 border-b border-gray-200/60 dark:border-slate-700">
          <div className="flex items-center justify-between px-4 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Docs
            </span>
            {activeWorkspace.myRole !== "guest" && (
              <button
                type="button"
                onClick={async () => {
                  const created = await createDoc({ title: "Untitled Page" });
                  if (created?._id) {
                    navigate(`/w/${activeWorkspace.slug}/docs/${created._id}`);
                  }
                }}
                className="p-1 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition"
                title="New Page"
                aria-label="New Page"
              >
                <LuFilePlus className="text-lg" />
              </button>
            )}
          </div>

          <div className="space-y-0.5">
            {docs
              .filter((d) => !d.parentId)
              .slice(0, 8)
              .map((doc) => {
                const isActive = activeMenu === `doc:${doc._id}`;
                const subpages = docs.filter(
                  (child) => String(child.parentId) === String(doc._id),
                );
                return (
                  <div key={doc._id}>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/w/${activeWorkspace.slug}/docs/${doc._id}`)
                      }
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-left transition ${
                        isActive
                          ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-medium"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                      }`}
                    >
                      <LuFileText className="text-lg shrink-0" />
                      <span className="truncate flex-1">{doc.title}</span>
                    </button>
                    {subpages.length > 0 && (
                      <div className="pl-6 space-y-0.5 mt-0.5">
                        {subpages.map((sub) => (
                          <button
                            key={sub._id}
                            type="button"
                            onClick={() =>
                              navigate(
                                `/w/${activeWorkspace.slug}/docs/${sub._id}`,
                              )
                            }
                            className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm text-left transition ${
                              activeMenu === `doc:${sub._id}`
                                ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-medium"
                                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700"
                            }`}
                          >
                            <LuFileText className="text-base shrink-0 opacity-75" />
                            <span className="truncate flex-1">{sub.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

            <button
              type="button"
              onClick={() => navigate(`/w/${activeWorkspace.slug}/trash`)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-left transition ${
                activeMenu === "Trash"
                  ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
              }`}
            >
              <LuTrash2 className="text-lg shrink-0" />
              <span className="truncate">Trash</span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation Links (aligned identically with Projects & Docs) */}
      <div className="space-y-0.5">
        {sideMenuData.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.label;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleClick(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-left transition ${
                isActive
                  ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
              }`}
            >
              <Icon className="text-lg shrink-0" />
              <span className="truncate">{item.label}</span>
              {item.label === "Chat" && chat?.unreadTotal > 0 && (
                <span
                  aria-label={`${chat.unreadTotal} tin chưa đọc`}
                  className="ml-auto rounded-full bg-blue-600 px-2 text-xs leading-5 text-white"
                >
                  {chat.unreadTotal > 99 ? "99+" : chat.unreadTotal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <CreateWorkspaceModal
        open={showCreateWorkspace}
        onClose={() => setShowCreateWorkspace(false)}
        onCreated={(ws) => {
          if (ws?.slug) navigate(`/w/${ws.slug}`);
        }}
      />

      <CreateProjectModal
        open={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        workspaceId={activeWorkspace?._id}
        onCreated={(project) => {
          if (activeWorkspace?.slug && project?.key) {
            navigate(`/w/${activeWorkspace.slug}/p/${project.key}`);
          }
        }}
      />
    </div>
  );
}
