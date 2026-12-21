import crypto from "node:crypto";
import Workspace from "../models/Workspace.js";
import WorkspaceMember, { WORKSPACE_ROLES } from "../models/WorkspaceMember.js";
import WorkspaceInvite, { INVITE_ROLES } from "../models/WorkspaceInvite.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import User from "../models/User.js";
import {
  ensurePersonalWorkspace,
  generateUniqueWorkspaceSlug,
  getAccessibleProjectsForWorkspace,
  getIdString,
  getWorkspaceAccess,
  isValidObjectId,
  slugify,
} from "../services/workspaceAccessService.js";
import { createNotification } from "./notificationController.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// @desc   List workspaces for current user (auto-creates personal workspace if none)
// @route  GET /api/workspaces
// @access Private
export const getMyWorkspaces = async (req, res) => {
  try {
    await ensurePersonalWorkspace(req.user);

    const memberships = await WorkspaceMember.find({ userId: req.user._id })
      .sort({ createdAt: 1 })
      .lean();

    const workspaceIds = memberships.map((m) => m.workspaceId);
    const workspaces = await Workspace.find({
      _id: { $in: workspaceIds },
      deletedAt: null,
    }).lean();

    const wsMap = new Map(workspaces.map((w) => [getIdString(w._id), w]));

    const memberCounts = await WorkspaceMember.aggregate([
      { $match: { workspaceId: { $in: workspaceIds } } },
      { $group: { _id: "$workspaceId", count: { $sum: 1 } } },
    ]);
    const memberCountMap = new Map(
      memberCounts.map((c) => [getIdString(c._id), c.count]),
    );

    const results = [];
    for (const membership of memberships) {
      const ws = wsMap.get(getIdString(membership.workspaceId));
      if (!ws) continue;

      const projects = await getAccessibleProjectsForWorkspace(
        ws._id,
        req.user,
      );

      results.push({
        ...ws,
        myRole: membership.role,
        memberCount: memberCountMap.get(getIdString(ws._id)) || 1,
        projectCount: projects.length,
        projects,
      });
    }

    res.json({ workspaces: results });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Create a new workspace
// @route  POST /api/workspaces
// @access Private
export const createWorkspace = async (req, res) => {
  try {
    const { name, slug, description, icon } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res
        .status(400)
        .json({ message: "Workspace name must be at least 2 characters" });
    }
    if (name.trim().length > 100) {
      return res
        .status(400)
        .json({ message: "Workspace name must be at most 100 characters" });
    }

    let finalSlug;
    if (slug && typeof slug === "string" && slug.trim()) {
      finalSlug = slugify(slug.trim());
      const exists = await Workspace.exists({ slug: finalSlug });
      if (exists) {
        return res
          .status(409)
          .json({ message: "Workspace slug is already taken" });
      }
    } else {
      finalSlug = await generateUniqueWorkspaceSlug(name.trim());
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      slug: finalSlug,
      description: typeof description === "string" ? description.trim() : "",
      icon:
        typeof icon === "string" && icon.trim()
          ? icon.trim().slice(0, 32)
          : "building",
      owner: req.user._id,
      isPersonal: false,
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: req.user._id,
      role: "owner",
    });

    res.status(201).json({
      message: "Workspace created successfully",
      workspace: {
        ...workspace.toObject(),
        myRole: "owner",
        memberCount: 1,
        projectCount: 0,
        projects: [],
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Get workspace details (by ID or slug)
// @route  GET /api/workspaces/:workspaceId
// @access Private (Workspace member)
export const getWorkspaceById = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const [projects, memberCount] = await Promise.all([
      getAccessibleProjectsForWorkspace(access.workspace._id, req.user),
      WorkspaceMember.countDocuments({ workspaceId: access.workspace._id }),
    ]);

    res.json({
      workspace: {
        ...access.workspace.toObject(),
        myRole: access.role,
        memberCount,
        projectCount: projects.length,
        projects,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Update workspace details
// @route  PATCH /api/workspaces/:workspaceId
// @access Private (Workspace owner/admin)
export const updateWorkspace = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageWorkspace) {
      return res
        .status(403)
        .json({ message: "Only workspace owners or admins can update settings" });
    }

    const { name, description, icon } = req.body;
    const workspace = access.workspace;

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res
          .status(400)
          .json({ message: "Workspace name must be at least 2 characters" });
      }
      if (name.trim().length > 100) {
        return res
          .status(400)
          .json({ message: "Workspace name must be at most 100 characters" });
      }
      workspace.name = name.trim();
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length > 500) {
        return res
          .status(400)
          .json({ message: "Description must be at most 500 characters" });
      }
      workspace.description = description.trim();
    }
    if (icon !== undefined && typeof icon === "string" && icon.trim()) {
      workspace.icon = icon.trim().slice(0, 16);
    }

    await workspace.save();
    res.json({
      message: "Workspace updated successfully",
      workspace: {
        ...workspace.toObject(),
        myRole: access.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Soft-delete workspace
// @route  DELETE /api/workspaces/:workspaceId
// @access Private (Workspace owner only)
export const deleteWorkspace = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.isOwner) {
      return res
        .status(403)
        .json({ message: "Only the workspace owner can delete this workspace" });
    }

    access.workspace.deletedAt = new Date();
    await access.workspace.save();

    res.json({ message: "Workspace deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   List workspace members
// @route  GET /api/workspaces/:workspaceId/members
// @access Private (Workspace member)
export const getWorkspaceMembers = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const members = await WorkspaceMember.find({
      workspaceId: access.workspace._id,
    })
      .populate("userId", "username email profileImageUrl role")
      .sort({ createdAt: 1 })
      .lean();

    const formatted = members
      .filter((m) => m.userId)
      .map((m) => ({
        _id: m._id,
        workspaceId: m.workspaceId,
        role: m.role,
        joinedAt: m.joinedAt,
        user: m.userId,
      }));

    res.json({ members: formatted });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Add existing user directly to workspace by userId or email
// @route  POST /api/workspaces/:workspaceId/members
// @access Private (Workspace owner/admin)
export const addWorkspaceMember = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageMembers) {
      return res
        .status(403)
        .json({ message: "Only workspace owners or admins can add members" });
    }

    const { userId, email, role = "member" } = req.body;
    if (!INVITE_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Role must be one of: ${INVITE_ROLES.join(", ")}`,
      });
    }

    let targetUser = null;
    if (userId) {
      if (!isValidObjectId(userId)) {
        return res.status(400).json({ message: "Invalid userId" });
      }
      targetUser = await User.findById(userId).select(
        "username email profileImageUrl role",
      );
    } else if (email && typeof email === "string") {
      targetUser = await User.findOne({
        email: email.trim().toLowerCase(),
      }).select("username email profileImageUrl role");
    } else {
      return res
        .status(400)
        .json({ message: "userId or email is required" });
    }

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const existing = await WorkspaceMember.findOne({
      workspaceId: access.workspace._id,
      userId: targetUser._id,
    });
    if (existing) {
      return res
        .status(409)
        .json({ message: "User is already a member of this workspace" });
    }

    const membership = await WorkspaceMember.create({
      workspaceId: access.workspace._id,
      userId: targetUser._id,
      role,
    });

    await createNotification(
      targetUser._id,
      `You were added to workspace "${access.workspace.name}" as ${role}`,
      "task_assigned",
    );

    res.status(201).json({
      message: "Member added successfully",
      member: {
        _id: membership._id,
        workspaceId: membership.workspaceId,
        role: membership.role,
        joinedAt: membership.joinedAt,
        user: targetUser,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Update workspace member role
// @route  PATCH /api/workspaces/:workspaceId/members/:userId
// @access Private (Workspace owner/admin)
export const updateWorkspaceMemberRole = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageMembers) {
      return res
        .status(403)
        .json({ message: "Only workspace owners or admins can update roles" });
    }

    const { role } = req.body;
    if (!WORKSPACE_ROLES.includes(role) || role === "owner") {
      return res.status(400).json({
        message: `Role must be one of: ${INVITE_ROLES.join(", ")}`,
      });
    }

    if (!isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const targetMembership = await WorkspaceMember.findOne({
      workspaceId: access.workspace._id,
      userId: req.params.userId,
    });
    if (!targetMembership) {
      return res.status(404).json({ message: "Workspace member not found" });
    }
    if (targetMembership.role === "owner") {
      return res
        .status(400)
        .json({ message: "Cannot change the workspace owner's role" });
    }

    targetMembership.role = role;
    await targetMembership.save();

    res.json({
      message: "Member role updated successfully",
      member: targetMembership,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Remove member from workspace (or leave workspace)
// @route  DELETE /api/workspaces/:workspaceId/members/:userId
// @access Private (Workspace owner/admin or self)
export const removeWorkspaceMember = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    if (!isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const isSelf = getIdString(req.user._id) === getIdString(req.params.userId);
    if (!access.canManageMembers && !isSelf) {
      return res.status(403).json({ message: "Access denied" });
    }

    const targetMembership = await WorkspaceMember.findOne({
      workspaceId: access.workspace._id,
      userId: req.params.userId,
    });
    if (!targetMembership) {
      return res.status(404).json({ message: "Workspace member not found" });
    }
    if (targetMembership.role === "owner") {
      return res
        .status(400)
        .json({ message: "Cannot remove the workspace owner" });
    }

    await WorkspaceMember.deleteOne({ _id: targetMembership._id });
    await ProjectMember.deleteMany({
      workspaceId: access.workspace._id,
      userId: req.params.userId,
    });

    res.json({ message: "Member removed from workspace" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Create a workspace invite
// @route  POST /api/workspaces/:workspaceId/invites
// @access Private (Workspace owner/admin)
export const createWorkspaceInvite = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageMembers) {
      return res
        .status(403)
        .json({ message: "Only workspace owners or admins can invite members" });
    }

    const { email, role = "member" } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Valid email is required" });
    }
    if (!INVITE_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Role must be one of: ${INVITE_ROLES.join(", ")}`,
      });
    }

    // Check if user is already a member
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      const existingMember = await WorkspaceMember.findOne({
        workspaceId: access.workspace._id,
        userId: existingUser._id,
      });
      if (existingMember) {
        return res
          .status(409)
          .json({ message: "User is already a member of this workspace" });
      }
    }

    // Revoke older pending invites for the same email
    await WorkspaceInvite.updateMany(
      {
        workspaceId: access.workspace._id,
        email: normalizedEmail,
        status: "pending",
      },
      { $set: { status: "revoked" } },
    );

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invite = await WorkspaceInvite.create({
      workspaceId: access.workspace._id,
      email: normalizedEmail,
      role,
      token,
      invitedBy: req.user._id,
      status: "pending",
      expiresAt,
    });

    res.status(201).json({
      message: "Invite created successfully",
      invite,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   List pending invites for workspace
// @route  GET /api/workspaces/:workspaceId/invites
// @access Private (Workspace owner/admin)
export const getWorkspaceInvites = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageMembers) {
      return res.status(403).json({ message: "Access denied" });
    }

    const invites = await WorkspaceInvite.find({
      workspaceId: access.workspace._id,
      status: "pending",
    })
      .populate("invitedBy", "username email")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ invites });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Revoke a pending workspace invite
// @route  DELETE /api/workspaces/:workspaceId/invites/:inviteId
// @access Private (Workspace owner/admin)
export const revokeWorkspaceInvite = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canManageMembers) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!isValidObjectId(req.params.inviteId)) {
      return res.status(400).json({ message: "Invalid invite ID" });
    }

    const invite = await WorkspaceInvite.findOneAndUpdate(
      {
        _id: req.params.inviteId,
        workspaceId: access.workspace._id,
        status: "pending",
      },
      { $set: { status: "revoked" } },
      { new: true },
    );

    if (!invite) {
      return res.status(404).json({ message: "Pending invite not found" });
    }

    res.json({ message: "Invite revoked successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Accept a workspace invite by token
// @route  POST /api/workspaces/invites/:token/accept
// @access Private
export const acceptWorkspaceInvite = async (req, res) => {
  try {
    const invite = await WorkspaceInvite.findOne({
      token: req.params.token,
      status: "pending",
    });

    if (!invite) {
      return res
        .status(404)
        .json({ message: "Invite not found or already used" });
    }

    if (invite.expiresAt < new Date()) {
      invite.status = "expired";
      await invite.save();
      return res.status(410).json({ message: "Invite has expired" });
    }

    if (invite.email !== req.user.email.toLowerCase()) {
      return res.status(403).json({
        message: "This invite was sent to a different email address",
      });
    }

    const workspace = await Workspace.findOne({
      _id: invite.workspaceId,
      deletedAt: null,
    });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace no longer exists" });
    }

    const existing = await WorkspaceMember.findOne({
      workspaceId: workspace._id,
      userId: req.user._id,
    });
    if (!existing) {
      await WorkspaceMember.create({
        workspaceId: workspace._id,
        userId: req.user._id,
        role: invite.role,
      });
    }

    invite.status = "accepted";
    await invite.save();

    res.json({
      message: "Joined workspace successfully",
      workspace,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
