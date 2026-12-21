export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const API_PATHS = {
  CHAT: {
    USERS: "/api/chat/users",
    CONVERSATIONS: "/api/chat/conversations",
    DIRECT: "/api/chat/conversations/direct",
    TASK: (taskId) => `/api/chat/tasks/${taskId}/conversation`,
    CONVERSATION: (id) => `/api/chat/conversations/${id}`,
    MESSAGES: (id) => `/api/chat/conversations/${id}/messages`,
    IMAGE: (id, messageId, imageId) =>
      `/api/chat/conversations/${id}/messages/${messageId}/images/${imageId}`,
    READ: (id) => `/api/chat/conversations/${id}/read`,
  },
  AUTH: {
    REGISTER: "/api/auth/register",
    LOGIN: "/api/auth/login",
    FORGOT_PASSWORD: "/api/auth/forgot-password",
    RESET_PASSWORD: "/api/auth/reset-password",
    PROFILE: "/api/auth/profile",
    UPDATE_PROFILE: "/api/auth/profile",
    GOOGLE_LOGIN: "/api/auth/google",
    GOOGLE_CALLBACK: "/api/auth/callback/google",
  },

  USERS: {
    GET_ALL_USERS: "/api/users",
    GET_ADMINS: "/api/users/admins",
    GET_ASSIGNABLE_USERS: "/api/users/assignable",
    TEAM_MEMBERS_SUMMARY: "/api/users/team-members-summary",
    GET_USER_BY_ID: (userId) => `/api/users/${userId}`,
    UPDATE_ROLE: (userId) => `/api/users/${userId}/role`,
    DELETE_USER: (userId) => `/api/users/${userId}`,
  },

  TASKS: {
    GET_ALL_TASKS: "/api/tasks",
    GET_TASK_BY_ID: (taskId) => `/api/tasks/${taskId}`,
    CREATE: "/api/tasks",
    UPDATE: (taskId) => `/api/tasks/${taskId}`,
    DELETE: (taskId) => `/api/tasks/${taskId}`,
    UPDATE_STATUS: (taskId) => `/api/tasks/${taskId}/status`,
    MOVE: (taskId) => `/api/tasks/${taskId}/move`,
    ACTIVITY: (taskId) => `/api/tasks/${taskId}/activity`,
    SEARCH: "/api/tasks/search",
    UPDATE_CHECKLIST: (taskId) => `/api/tasks/${taskId}/todo`,
    DASHBOARD_DATA: "/api/tasks/dashboard-data",
    USER_DASHBOARD_DATA: "/api/tasks/user-dashboard-data",
    TOGGLE_PIN: (taskId) => `/api/tasks/${taskId}/pin`,
  },

  REPORTS: {
    EXPORT_MY_TASKS: "/api/reports/export/my-tasks",
    EXPORT_TEAM_MEMBERS: "/api/reports/export/team-members",
    EXPORT_TASKS: "/api/reports/export/tasks",
    EXPORT_USERS: "/api/reports/export/users",
  },

  NOTIFICATIONS: {
    GET_ALL: "/api/notifications",
    MARK_ALL_AS_READ: "/api/notifications/read-all",
    CLEAR_ALL: "/api/notifications/clear-all",
    MARK_AS_READ: (notificationId) =>
      `/api/notifications/${notificationId}/read`,
  },

  IMAGES: {
    UPLOAD_IMAGE: "/api/auth/upload-image",
    UPLOAD_GENERAL_IMAGE: "/api/upload/image",
  },

  WORKSPACES: {
    LIST: "/api/workspaces",
    CREATE: "/api/workspaces",
    BY_ID: (workspaceId) => `/api/workspaces/${workspaceId}`,
    UPDATE: (workspaceId) => `/api/workspaces/${workspaceId}`,
    DELETE: (workspaceId) => `/api/workspaces/${workspaceId}`,
    MEMBERS: (workspaceId) => `/api/workspaces/${workspaceId}/members`,
    MEMBER: (workspaceId, userId) =>
      `/api/workspaces/${workspaceId}/members/${userId}`,
    INVITES: (workspaceId) => `/api/workspaces/${workspaceId}/invites`,
    REVOKE_INVITE: (workspaceId, inviteId) =>
      `/api/workspaces/${workspaceId}/invites/${inviteId}`,
    ACCEPT_INVITE: (token) => `/api/workspaces/invites/${token}/accept`,
    PROJECTS: (workspaceId) => `/api/workspaces/${workspaceId}/projects`,
    DOCS: (workspaceId) => `/api/workspaces/${workspaceId}/docs`,
  },

  PROJECTS: {
    BY_ID: (projectId) => `/api/projects/${projectId}`,
    UPDATE: (projectId) => `/api/projects/${projectId}`,
    DELETE: (projectId) => `/api/projects/${projectId}`,
    MEMBERS: (projectId) => `/api/projects/${projectId}/members`,
    MEMBER: (projectId, userId) =>
      `/api/projects/${projectId}/members/${userId}`,
    SPRINTS: (projectId) => `/api/projects/${projectId}/sprints`,
  },

  DOCS: {
    BY_ID: (docId) => `/api/docs/${docId}`,
    UPDATE: (docId) => `/api/docs/${docId}`,
    DELETE: (docId) => `/api/docs/${docId}`,
    RESTORE: (docId) => `/api/docs/${docId}/restore`,
    RESTORE_VERSION: (docId, versionId) =>
      `/api/docs/${docId}/versions/${versionId}/restore`,
    LINKS: (docId) => `/api/docs/${docId}/links`,
    UNLINK: (docId, taskId) => `/api/docs/${docId}/links/${taskId}`,
    BY_TASK: (taskId) => `/api/docs/by-task/${taskId}`,
  },

  SPRINTS: {
    UPDATE: (sprintId) => `/api/sprints/${sprintId}`,
    DELETE: (sprintId) => `/api/sprints/${sprintId}`,
  },
};

export const buildApiUrl = (path) => `${BASE_URL}${path}`;
