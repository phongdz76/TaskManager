import React, { useState } from "react";
import toast from "react-hot-toast";
import { LuLock, LuGlobe } from "react-icons/lu";
import { useWorkspace } from "../../context/workspaceContext";
import { PROJECT_ICON_OPTIONS } from "./WorkspaceIcon";
import WorkspaceModal from "./WorkspaceModal";

const suggestKey = (name) => {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  }
  return (words[0] || "").slice(0, 4).toUpperCase();
};

export default function CreateProjectModal({
  open,
  onClose,
  workspaceId,
  onCreated,
}) {
  const { createProject } = useWorkspace();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("folder");
  const [visibility, setVisibility] = useState("workspace");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleNameChange = (value) => {
    setName(value);
    if (!keyEdited) {
      setKey(suggestKey(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!workspaceId) {
      toast.error("Select a workspace first");
      return;
    }
    if (name.trim().length < 2) {
      toast.error("Project name must be at least 2 characters");
      return;
    }
    setSubmitting(true);
    try {
      const project = await createProject(workspaceId, {
        name: name.trim(),
        key: key.trim().toUpperCase() || undefined,
        description: description.trim(),
        icon,
        visibility,
      });
      toast.success(`Project "${project.name}" (${project.key}) created`);
      setName("");
      setKey("");
      setKeyEdited(false);
      setDescription("");
      setIcon("folder");
      setVisibility("workspace");
      onCreated?.(project);
      onClose();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to create project",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceModal title="Create Project" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Icon
          </label>
          <div className="flex flex-wrap gap-2">
            {PROJECT_ICON_OPTIONS.map(({ key: iconKey, label, Icon }) => (
              <button
                key={iconKey}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setIcon(iconKey)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border transition ${
                  icon === iconKey
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                    : "border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                }`}
              >
                {React.createElement(Icon)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Project Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Mobile App"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Key *
            </label>
            <input
              type="text"
              value={key}
              onChange={(e) => {
                setKeyEdited(true);
                setKey(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 10),
                );
              }}
              placeholder="APP"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-semibold uppercase text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Visibility
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setVisibility("workspace")}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-sm transition ${
                visibility === "workspace"
                  ? "border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                  : "border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300"
              }`}
            >
              <LuGlobe className="text-lg shrink-0" />
              <div>
                <div className="font-semibold">Workspace</div>
                <div className="text-xs opacity-75">All members</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setVisibility("private")}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-sm transition ${
                visibility === "private"
                  ? "border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                  : "border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300"
              }`}
            >
              <LuLock className="text-lg shrink-0" />
              <div>
                <div className="font-semibold">Private</div>
                <div className="text-xs opacity-75">Invited only</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this project about?"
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
            {submitting ? "Creating..." : "Create Project"}
          </button>
        </div>
      </form>
    </WorkspaceModal>
  );
}
