import React, { useContext, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Auth Pages
import Login from "./pages/Auth/Login";
import SignUp from "./pages/Auth/SignUp";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import OAuthCallback from "./pages/Auth/OAuthCallback";

// Admin Pages
import AdminDashboard from "./pages/Admin/Dashboard";
import AdminCreateTask from "./pages/Admin/CreateTask";
import AdminEditTask from "./pages/Admin/EditTask";
import ManagerTask from "./pages/Admin/ManagerTask";
import AdminViewTaskDetails from "./pages/Admin/ViewTaskDetails";
import ManagerUser from "./pages/Admin/ManagerUser";
import TeamMembers from "./pages/Admin/TeamMembers";
import AllUserTasks from "./pages/Admin/ManagerAllTasks";
import AdminProfile from "./pages/Admin/Profile";

// User Pages
import UserDashboard from "./pages/User/UserDashboard";
import UserCreateTask from "./pages/User/CreateTask";
import UserEditTask from "./pages/User/EditTask";
import MyTasks from "./pages/User/MyTasks";
import ViewTaskDetails from "./pages/User/ViewTaskDetails";
import UserTeamMembers from "./pages/User/TeamMembers";
import UserProfile from "./pages/User/Profile";

// Routes
import PrivateRoute from "./routes/PrivateRoute";

// Context
import UserProvider, { UserContext } from "./context/userContext";
import WorkspaceProvider from "./context/workspaceContext";
import ChatProvider from "./context/chatContext";
import ChatPage from "./pages/Chat/ChatPage";
import FloatingChatDock from "./components/chat/FloatingChatDock";

// Unified Workspace / Project Pages
import WorkspaceOverviewPage from "./pages/Workspace/WorkspaceOverviewPage";
import WorkspaceSettingsPage from "./pages/Workspace/WorkspaceSettingsPage";
import ProjectBoardPage from "./pages/Workspace/ProjectBoardPage";
import DocumentPage from "./pages/Workspace/DocumentPage";
import WorkspaceTrashPage from "./pages/Workspace/WorkspaceTrashPage";

function StartupRedirect() {
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Loading...
      </div>
    );
  }

  if (user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user?.role === "user") {
    return <Navigate to="/user/dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
}

export default function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return (
    <UserProvider>
      <div>
        <Toaster position="top-right" />
        <Router>
          <WorkspaceProvider>
            <ChatProvider>
              <Routes>
                {/* Auth Routes */}
                <Route path="/" element={<StartupRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<SignUp />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/oauth-callback" element={<OAuthCallback />} />

                {/* Unified Workspace & Project Routes (Role-agnostic URLs) */}
                <Route element={<PrivateRoute />}>
                  <Route
                    path="/w/:workspaceSlug"
                    element={<WorkspaceOverviewPage />}
                  />
                  <Route
                    path="/w/:workspaceSlug/settings"
                    element={<WorkspaceSettingsPage />}
                  />
                  <Route
                    path="/w/:workspaceSlug/p/:projectKey"
                    element={<ProjectBoardPage />}
                  />
                  <Route
                    path="/w/:workspaceSlug/docs/:docId"
                    element={<DocumentPage />}
                  />
                  <Route
                    path="/w/:workspaceSlug/trash"
                    element={<WorkspaceTrashPage />}
                  />
                  <Route
                    path="/w/:workspaceSlug/tasks/:id"
                    element={<ViewTaskDetails />}
                  />
                  <Route
                    path="/w/:workspaceSlug/tasks/:id/edit"
                    element={<UserEditTask />}
                  />
                  <Route
                    path="/w/:workspaceSlug/create-task"
                    element={<UserCreateTask />}
                  />
                </Route>

                {/* Legacy Admin Routes (preserved for backward compatibility) */}
              <Route element={<PrivateRoute allowedRoles={["admin"]} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route
                  path="/admin/create-task"
                  element={<AdminCreateTask />}
                />
                <Route
                  path="/admin/tasks/create"
                  element={<AdminCreateTask />}
                />
                <Route
                  path="/admin/tasks/edit/:id"
                  element={<AdminEditTask />}
                />
                <Route
                  path="/admin/task-details/:id"
                  element={<AdminViewTaskDetails />}
                />
                <Route path="/admin/tasks" element={<ManagerTask />} />
                <Route path="/admin/team-members" element={<TeamMembers />} />
                <Route path="/admin/users" element={<ManagerUser />} />
                <Route
                  path="/admin/all-user-tasks"
                  element={<AllUserTasks />}
                />
                <Route path="/admin/profile" element={<AdminProfile />} />
                <Route path="/admin/chat" element={<ChatPage />} />
              </Route>

              {/* User Routes */}
              <Route element={<PrivateRoute allowedRoles={["user"]} />}>
                <Route path="/user/dashboard" element={<UserDashboard />} />
                <Route path="/user/create-task" element={<UserCreateTask />} />
                <Route path="/user/tasks/edit/:id" element={<UserEditTask />} />
                <Route path="/user/my-tasks" element={<MyTasks />} />
                <Route
                  path="/user/team-members"
                  element={<UserTeamMembers />}
                />
                <Route path="/user/profile" element={<UserProfile />} />
                <Route path="/user/chat" element={<ChatPage />} />
                <Route
                  path="/user/task-details/:id"
                  element={<ViewTaskDetails />}
                />
              </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <FloatingChatDock />
            </ChatProvider>
          </WorkspaceProvider>
        </Router>
      </div>
    </UserProvider>
  );
}
