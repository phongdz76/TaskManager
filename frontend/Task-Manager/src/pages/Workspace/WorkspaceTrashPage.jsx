import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import moment from "moment";
import { LuFileText, LuRotateCcw, LuTrash2 } from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import PageContainer from "../../components/common/PageContainer";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useWorkspace } from "../../context/workspaceContext";

export default function WorkspaceTrashPage() {
  const { workspaceSlug } = useParams();
  const navigate = useNavigate();
  const { workspaces, activeWorkspace, selectWorkspace, refreshDocs } =
    useWorkspace();

  const workspace =
    workspaces.find((w) => w.slug === workspaceSlug) || activeWorkspace;

  const [trashDocs, setTrashDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (workspaceSlug) selectWorkspace(workspaceSlug);
  }, [workspaceSlug, selectWorkspace]);

  const fetchTrash = useCallback(async () => {
    if (!workspace?._id) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get(
        API_PATHS.WORKSPACES.DOCS(workspace._id),
        { params: { trash: true } },
      );
      setTrashDocs(res.data?.docs || []);
    } catch {
      setTrashDocs([]);
    } finally {
      setLoading(false);
    }
  }, [workspace?._id]);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const handleRestore = async (docId) => {
    try {
      await axiosInstance.post(API_PATHS.DOCS.RESTORE(docId));
      toast.success("Page restored");
      fetchTrash();
      refreshDocs?.();
      navigate(`/w/${workspaceSlug}/docs/${docId}`);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to restore");
    }
  };

  const handlePermanentDelete = async (docId) => {
    try {
      await axiosInstance.delete(API_PATHS.DOCS.DELETE(docId), {
        params: { permanent: true },
      });
      toast.success("Deleted permanently");
      fetchTrash();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <DashboardLayout activeMenu="Trash">
      <PageContainer className="max-w-4xl">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              Trash
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Restore deleted pages or remove them permanently.
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6">
            {loading ? (
              <p className="text-sm text-gray-400">Loading trash...</p>
            ) : trashDocs.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">
                Trash is empty.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {trashDocs.map((doc) => (
                  <div
                    key={doc._id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <LuFileText className="text-lg text-gray-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">
                          {doc.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          Deleted {moment(doc.deletedAt).fromNow()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRestore(doc._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 transition"
                      >
                        <LuRotateCcw className="text-sm" /> Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDelete(doc._id)}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition"
                        title="Delete permanently"
                        aria-label="Delete permanently"
                      >
                        <LuTrash2 className="text-base" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </PageContainer>
    </DashboardLayout>
  );
}
