import React, { useState } from "react";
import toast from "react-hot-toast";
import { useWorkspace } from "../../context/workspaceContext";
import { WORKSPACE_ICON_OPTIONS } from "./WorkspaceIcon";
import WorkspaceModal from "./WorkspaceModal";

export default function CreateWorkspaceModal({ open, onClose, onCreated }) {
  const { createWorkspace } = useWorkspace();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("building");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Workspace name must be at least 2 characters");
      return;
    }
    setSubmitting(true);
    try {
      const ws = await createWorkspace({
        name: name.trim(),
        description: description.trim(),
        icon,
      });
      toast.success(`Workspace "${ws.name}" created`);
      setName("");
      setDescription("");
      setIcon("building");
      onCreated?.(ws);
      onClose();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to create workspace",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceModal title="Create Workspace" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Icon
          </label>
          <div className="flex flex-wrap gap-2">
            {WORKSPACE_ICON_OPTIONS.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setIcon(key)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border transition ${
                  icon === key
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                    : "border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                }`}
              >
                {React.createElement(Icon)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Workspace Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Product Engineering"
            className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description for your team"
            className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {submitting ? "Creating..." : "Create Workspace"}
          </button>
        </div>
      </form>
    </WorkspaceModal>
  );
}
