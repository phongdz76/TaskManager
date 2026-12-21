import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";
import { UserContext } from "./userContext";

export const WorkspaceContext = createContext(null);

const STORAGE_KEY = "activeWorkspaceSlug";

export default function WorkspaceProvider({ children }) {
  const { user } = useContext(UserContext) || {};
  const [workspaces, setWorkspaces] = useState([]);
  const [docs, setDocs] = useState([]);
  const [activeSlug, setActiveSlug] = useState(
    () => localStorage.getItem(STORAGE_KEY) || "",
  );
  const [loading, setLoading] = useState(false);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      return [];
    }
    setLoading(true);
    try {
      const response = await axiosInstance.get(API_PATHS.WORKSPACES.LIST);
      const list = response.data?.workspaces || [];
      setWorkspaces(list);
      setActiveSlug((prev) => {
        if (prev && list.some((w) => w.slug === prev)) return prev;
        const firstSlug = list[0]?.slug || "";
        if (firstSlug) localStorage.setItem(STORAGE_KEY, firstSlug);
        return firstSlug;
      });
      return list;
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshWorkspaces();
    } else {
      setWorkspaces([]);
    }
  }, [user, refreshWorkspaces]);

  const selectWorkspace = useCallback((slug) => {
    if (!slug) return;
    setActiveSlug(slug);
    localStorage.setItem(STORAGE_KEY, slug);
  }, []);

  const createWorkspace = useCallback(async (payload) => {
    const response = await axiosInstance.post(
      API_PATHS.WORKSPACES.CREATE,
      payload,
    );
    const created = response.data?.workspace;
    if (created) {
      setWorkspaces((prev) => [...prev, created]);
      setActiveSlug(created.slug);
      localStorage.setItem(STORAGE_KEY, created.slug);
    }
    return created;
  }, []);

  const createProject = useCallback(async (workspaceId, payload) => {
    const response = await axiosInstance.post(
      API_PATHS.WORKSPACES.PROJECTS(workspaceId),
      payload,
    );
    const created = response.data?.project;
    if (created) {
      setWorkspaces((prev) =>
        prev.map((ws) =>
          ws._id === workspaceId
            ? {
                ...ws,
                projects: [...(ws.projects || []), created],
                projectCount: (ws.projectCount || 0) + 1,
              }
            : ws,
        ),
      );
    }
    return created;
  }, []);

  const activeWorkspace = useMemo(
    () =>
      workspaces.find((w) => w.slug === activeSlug) || workspaces[0] || null,
    [workspaces, activeSlug],
  );

  const refreshDocs = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setDocs([]);
      return [];
    }
    try {
      const response = await axiosInstance.get(
        API_PATHS.WORKSPACES.DOCS(activeWorkspace._id),
      );
      const list = response.data?.docs || [];
      setDocs(list);
      return list;
    } catch {
      setDocs([]);
      return [];
    }
  }, [activeWorkspace?._id]);

  useEffect(() => {
    if (activeWorkspace?._id) {
      refreshDocs();
    } else {
      setDocs([]);
    }
  }, [activeWorkspace?._id, refreshDocs]);

  const createDoc = useCallback(
    async (payload = {}) => {
      if (!activeWorkspace?._id) return null;
      const response = await axiosInstance.post(
        API_PATHS.WORKSPACES.DOCS(activeWorkspace._id),
        payload,
      );
      const created = response.data?.doc;
      if (created) {
        setDocs((prev) => [created, ...prev]);
      }
      return created;
    },
    [activeWorkspace?._id],
  );

  const projects = useMemo(
    () => activeWorkspace?.projects || [],
    [activeWorkspace],
  );

  const value = useMemo(
    () => ({
      workspaces,
      activeWorkspace,
      projects,
      docs,
      loading,
      refreshWorkspaces,
      refreshDocs,
      selectWorkspace,
      createWorkspace,
      createProject,
      createDoc,
    }),
    [
      workspaces,
      activeWorkspace,
      projects,
      docs,
      loading,
      refreshWorkspaces,
      refreshDocs,
      selectWorkspace,
      createWorkspace,
      createProject,
      createDoc,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    return {
      workspaces: [],
      activeWorkspace: null,
      projects: [],
      docs: [],
      loading: false,
      refreshWorkspaces: async () => [],
      refreshDocs: async () => [],
      selectWorkspace: () => {},
      createWorkspace: async () => null,
      createProject: async () => null,
      createDoc: async () => null,
    };
  }
  return ctx;
}
