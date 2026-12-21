import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import moment from "moment";
import {
  LuChevronRight,
  LuFilePlus,
  LuFileText,
  LuHistory,
  LuLink2,
  LuRotateCcw,
  LuSave,
  LuTrash2,
  LuUnlink,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import PageContainer from "../../components/common/PageContainer";
import BlockEditor from "../../components/docs/BlockEditor";
import IssueTypeBadge from "../../components/workspace/IssueTypeBadge";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useWorkspace } from "../../context/workspaceContext";

export default function DocumentPage() {
  const { workspaceSlug, docId } = useParams();
  const navigate = useNavigate();
  const { workspaces, activeWorkspace, selectWorkspace, refreshDocs } =
    useWorkspace();

  const workspace =
    workspaces.find((w) => w.slug === workspaceSlug) || activeWorkspace;

  const [doc, setDoc] = useState(null);
  const [children, setChildren] = useState([]);
  const [canWrite, setCanWrite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showVersions, setShowVersions] = useState(false);

  // Link issue search state
  const [issueQuery, setIssueQuery] = useState("");
  const [issueMatches, setIssueMatches] = useState([]);

  useEffect(() => {
    if (workspaceSlug) selectWorkspace(workspaceSlug);
  }, [workspaceSlug, selectWorkspace]);

  const fetchDoc = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get(API_PATHS.DOCS.BY_ID(docId));
      setDoc(res.data.doc);
      setChildren(res.data.children || []);
      setCanWrite(Boolean(res.data.canWrite));
    } catch {
      toast.error("Could not load document");
      setDoc(null);
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    fetchDoc();
  }, [fetchDoc]);

  useEffect(() => {
    const q = issueQuery.trim();
    if (!q) {
      setIssueMatches([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await axiosInstance.get(API_PATHS.TASKS.SEARCH, {
          params: { q, limit: 6 },
        });
        setIssueMatches(res.data?.tasks || []);
      } catch {
        setIssueMatches([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [issueQuery]);

  const handleSave = async (saveVersion = false) => {
    if (!doc || !canWrite) return;
    setSaving(true);
    try {
      const res = await axiosInstance.patch(API_PATHS.DOCS.UPDATE(doc._id), {
        title: doc.title,
        blocks: doc.blocks,
        saveVersion,
      });
      setDoc((prev) => ({ ...prev, ...res.data.doc }));
      refreshDocs?.();
      toast.success(saveVersion ? "Version snapshot saved" : "Saved");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to save document");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSubpage = async () => {
    if (!workspace?._id || !doc?._id) return;
    try {
      const res = await axiosInstance.post(
        API_PATHS.WORKSPACES.DOCS(workspace._id),
        {
          title: "Untitled Subpage",
          parentId: doc._id,
          projectId: doc.projectId || undefined,
        },
      );
      refreshDocs?.();
      navigate(`/w/${workspaceSlug}/docs/${res.data.doc._id}`);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to create subpage",
      );
    }
  };

  const handleMoveToTrash = async () => {
    if (!doc?._id) return;
    try {
      await axiosInstance.delete(API_PATHS.DOCS.DELETE(doc._id));
      toast.success("Moved to trash");
      refreshDocs?.();
      navigate(`/w/${workspaceSlug}/trash`);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete page");
    }
  };

  const handleRestoreVersion = async (versionId) => {
    if (!doc?._id) return;
    try {
      await axiosInstance.post(
        API_PATHS.DOCS.RESTORE_VERSION(doc._id, versionId),
      );
      toast.success("Version restored");
      setShowVersions(false);
      fetchDoc();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not restore version");
    }
  };

  const handleLinkTask = async (taskId) => {
    if (!doc?._id) return;
    try {
      const res = await axiosInstance.post(API_PATHS.DOCS.LINKS(doc._id), {
        taskId,
      });
      setDoc((prev) => ({ ...prev, linkedTaskIds: res.data.linkedTasks }));
      setIssueQuery("");
      setIssueMatches([]);
      toast.success("Issue linked");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not link issue");
    }
  };

  const handleUnlinkTask = async (taskId) => {
    if (!doc?._id) return;
    try {
      await axiosInstance.delete(API_PATHS.DOCS.UNLINK(doc._id, taskId));
      setDoc((prev) => ({
        ...prev,
        linkedTaskIds: (prev.linkedTaskIds || []).filter(
          (t) => (t._id || t) !== taskId,
        ),
      }));
      toast.success("Issue unlinked");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not unlink issue");
    }
  };

  return (
    <DashboardLayout activeMenu={`doc:${docId}`}>
      <PageContainer className="max-w-5xl">
        {loading ? (
          <div className="text-sm text-gray-500">Loading document...</div>
        ) : !doc ? (
          <div className="rounded-2xl bg-white dark:bg-slate-800 p-8 text-center border border-gray-100 dark:border-slate-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              Document not found
            </h2>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Breadcrumb & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 flex-wrap">
                <button
                  type="button"
                  onClick={() => navigate(`/w/${workspaceSlug}`)}
                  className="hover:text-blue-600 transition"
                >
                  {workspace?.name || workspaceSlug}
                </button>
                {doc.parentId && (
                  <>
                    <LuChevronRight className="text-sm" />
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/w/${workspaceSlug}/docs/${doc.parentId._id}`)
                      }
                      className="hover:text-blue-600 transition"
                    >
                      {doc.parentId.title}
                    </button>
                  </>
                )}
                <LuChevronRight className="text-sm" />
                <span className="font-medium text-gray-800 dark:text-gray-100">
                  {doc.title}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {canWrite && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSave(false)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                      <LuSave className="text-base" />
                      {saving ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                    >
                      Snapshot
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateSubpage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                    >
                      <LuFilePlus className="text-base" /> Subpage
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowVersions((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                >
                  <LuHistory className="text-base" /> History (
                  {doc.versions?.length || 0})
                </button>
                {canWrite && (
                  <button
                    type="button"
                    onClick={handleMoveToTrash}
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition"
                    title="Move to Trash"
                    aria-label="Move to Trash"
                  >
                    <LuTrash2 className="text-base" />
                  </button>
                )}
              </div>
            </div>

            {/* Version History Panel */}
            {showVersions && (
              <div className="rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                  Version History
                </h3>
                {!doc.versions || doc.versions.length === 0 ? (
                  <p className="text-sm text-gray-400">
                    No saved snapshots yet. Click "Snapshot" to save a restore
                    point.
                  </p>
                ) : (
                  doc.versions.map((ver) => (
                    <div
                      key={ver._id}
                      className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-gray-100 dark:border-slate-700 text-sm"
                    >
                      <div>
                        <p className="font-medium text-gray-800 dark:text-gray-100">
                          {ver.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          Saved {moment(ver.savedAt).fromNow()} by{" "}
                          {ver.savedBy?.username || "User"}
                        </p>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => handleRestoreVersion(ver._id)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                        >
                          <LuRotateCcw className="text-sm" /> Restore
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Main Notion-style Page Canvas */}
            <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <LuFileText className="text-xl" />
                </div>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={doc.title}
                  onChange={(e) =>
                    setDoc((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Untitled Page"
                  className="w-full text-2xl font-bold text-gray-800 dark:text-gray-100 bg-transparent focus:outline-none"
                />
              </div>

              <BlockEditor
                blocks={doc.blocks}
                canWrite={canWrite}
                onChange={(nextBlocks) =>
                  setDoc((prev) => ({ ...prev, blocks: nextBlocks }))
                }
              />
            </div>

            {/* Subpages */}
            {children.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-3">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                  Subpages ({children.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {children.map((child) => (
                    <button
                      key={child._id}
                      type="button"
                      onClick={() =>
                        navigate(`/w/${workspaceSlug}/docs/${child._id}`)
                      }
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-900/40 hover:border-blue-400 text-left transition"
                    >
                      <LuFileText className="text-base text-blue-600 shrink-0" />
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                        {child.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Two-Way Linked Issues Panel */}
            <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <LuLink2 className="text-lg text-blue-600" />
                <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                  Linked Issues ({doc.linkedTaskIds?.length || 0})
                </h3>
              </div>

              {canWrite && (
                <div className="relative">
                  <input
                    type="text"
                    value={issueQuery}
                    onChange={(e) => setIssueQuery(e.target.value)}
                    placeholder="Search issue by key or title to link (e.g. APP-1)..."
                    className="w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {issueMatches.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 z-20 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 shadow-lg p-1.5 space-y-1">
                      {issueMatches.map((t) => (
                        <button
                          key={t._id}
                          type="button"
                          onClick={() => handleLinkTask(t._id)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-700 transition"
                        >
                          <IssueTypeBadge type={t.issueType} />
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {t.issueKey || "Task"}
                          </span>
                          <span className="truncate text-gray-800 dark:text-gray-100">
                            {t.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!doc.linkedTaskIds || doc.linkedTaskIds.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No issues linked to this document yet.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                  {doc.linkedTaskIds.map((task) => (
                    <div
                      key={task._id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/w/${workspaceSlug}/tasks/${task._id}`)
                        }
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 hover:text-blue-600 transition"
                      >
                        <IssueTypeBadge type={task.issueType} />
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                          {task.issueKey || "Task"}
                        </span>
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                          {task.title}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 shrink-0">
                          {task.status}
                        </span>
                      </button>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => handleUnlinkTask(task._id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                          title="Unlink issue"
                        >
                          <LuUnlink className="text-base" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
