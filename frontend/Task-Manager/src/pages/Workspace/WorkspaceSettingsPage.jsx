import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuCopy,
  LuMailPlus,
  LuTrash2,
  LuUserPlus,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import PageContainer from "../../components/common/PageContainer";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { useWorkspace } from "../../context/workspaceContext";

export default function WorkspaceSettingsPage() {
  const { workspaceSlug } = useParams();
  const navigate = useNavigate();
  const { workspaces, activeWorkspace, refreshWorkspaces, selectWorkspace } =
    useWorkspace();

  const workspace =
    workspaces.find((w) => w.slug === workspaceSlug) || activeWorkspace;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState("member");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [saving, setSaving] = useState(false);

  const canManage =
    workspace?.myRole === "owner" || workspace?.myRole === "admin";

  useEffect(() => {
    if (workspaceSlug) selectWorkspace(workspaceSlug);
  }, [workspaceSlug, selectWorkspace]);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name || "");
      setDescription(workspace.description || "");
    }
  }, [workspace]);

  const fetchMembersAndInvites = useCallback(async () => {
    if (!workspace?._id) return;
    try {
      const memRes = await axiosInstance.get(
        API_PATHS.WORKSPACES.MEMBERS(workspace._id),
      );
      setMembers(memRes.data?.members || []);
      if (canManage) {
        const invRes = await axiosInstance.get(
          API_PATHS.WORKSPACES.INVITES(workspace._id),
        );
        setInvites(invRes.data?.invites || []);
      }
    } catch {
      // handled gracefully
    }
  }, [workspace?._id, canManage]);

  useEffect(() => {
    fetchMembersAndInvites();
  }, [fetchMembersAndInvites]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!workspace?._id) return;
    setSaving(true);
    try {
      await axiosInstance.patch(API_PATHS.WORKSPACES.UPDATE(workspace._id), {
        name: name.trim(),
        description: description.trim(),
      });
      await refreshWorkspaces();
      toast.success("Workspace settings updated");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!workspace?._id || !addEmail.trim()) return;
    try {
      await axiosInstance.post(API_PATHS.WORKSPACES.MEMBERS(workspace._id), {
        email: addEmail.trim(),
        role: addRole,
      });
      toast.success("Member added to workspace");
      setAddEmail("");
      fetchMembersAndInvites();
      refreshWorkspaces();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not add member");
    }
  };

  const handleCreateInvite = async (e) => {
    e.preventDefault();
    if (!workspace?._id || !inviteEmail.trim()) return;
    try {
      await axiosInstance.post(API_PATHS.WORKSPACES.INVITES(workspace._id), {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      toast.success("Invite created");
      setInviteEmail("");
      fetchMembersAndInvites();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not create invite");
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await axiosInstance.patch(
        API_PATHS.WORKSPACES.MEMBER(workspace._id, userId),
        { role: newRole },
      );
      toast.success("Role updated");
      fetchMembersAndInvites();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update role");
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await axiosInstance.delete(
        API_PATHS.WORKSPACES.MEMBER(workspace._id, userId),
      );
      toast.success("Member removed");
      fetchMembersAndInvites();
      refreshWorkspaces();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not remove member");
    }
  };

  const handleRevokeInvite = async (inviteId) => {
    try {
      await axiosInstance.delete(
        API_PATHS.WORKSPACES.REVOKE_INVITE(workspace._id, inviteId),
      );
      toast.success("Invite revoked");
      fetchMembersAndInvites();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not revoke invite");
    }
  };

  return (
    <DashboardLayout activeMenu="Workspace">
      <PageContainer className="max-w-4xl">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/w/${workspaceSlug}`)}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 transition"
              aria-label="Back to workspace"
            >
              <LuArrowLeft className="text-lg" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                Workspace Settings & Members
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {workspace?.name || workspaceSlug}
              </p>
            </div>
          </div>

          {/* General Settings */}
          {canManage && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                General
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          )}

          {/* Members List */}
          <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              Members ({members.length})
            </h2>

            {canManage && (
              <form
                onSubmit={handleAddMember}
                className="flex flex-col sm:flex-row gap-2.5 pb-4 border-b border-gray-100 dark:border-slate-700"
              >
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="Add existing user by email..."
                  className="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                  required
                />
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                  <option value="guest">Guest</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                >
                  <LuUserPlus className="text-base" /> Add
                </button>
              </form>
            )}

            <div className="divide-y divide-gray-100 dark:divide-slate-700">
              {members.map((m) => (
                <div
                  key={m._id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                      {m.user?.username || "Unknown"}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {m.user?.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && m.role !== "owner" ? (
                      <>
                        <select
                          value={m.role}
                          onChange={(e) =>
                            handleRoleChange(m.user._id, e.target.value)
                          }
                          className="rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-gray-800 dark:text-gray-200"
                        >
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                          <option value="guest">Guest</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user._id)}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                          aria-label="Remove member"
                        >
                          <LuTrash2 className="text-base" />
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-medium capitalize px-3 py-1 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-200">
                        {m.role}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Invites */}
          {canManage && (
            <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                Pending Invites ({invites.length})
              </h2>
              <form
                onSubmit={handleCreateInvite}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Invite email address..."
                  className="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                  required
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                  <option value="guest">Guest</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                >
                  <LuMailPlus className="text-base" /> Create Invite
                </button>
              </form>

              {invites.length > 0 && (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                  {invites.map((inv) => (
                    <div
                      key={inv._id}
                      className="py-3 flex items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <span className="font-medium text-gray-800 dark:text-gray-100">
                          {inv.email}
                        </span>
                        <span className="ml-2 text-sm capitalize text-gray-500">
                          ({inv.role})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(inv.token);
                            toast.success("Invite token copied");
                          }}
                          className="inline-flex items-center gap-1.5 text-sm px-3 py-1 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition"
                        >
                          <LuCopy className="text-sm" /> Copy Token
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRevokeInvite(inv._id)}
                          className="text-sm text-red-500 hover:underline px-2"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </PageContainer>
    </DashboardLayout>
  );
}
