import Project, { PROJECT_VISIBILITIES } from "../models/Project.js";
import ProjectMember, { PROJECT_ROLES } from "../models/ProjectMember.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import Task from "../models/Task.js";
import {
  getAccessibleProjectsForWorkspace,
  getIdString,
  getProjectAccess,
  getWorkspaceAccess,
  isValidObjectId,
} from "../services/workspaceAccessService.js";

const KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

const generateProjectKey = (name = "") => {
  const cleaned = String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  let key = "";
  if (words.length >= 2) {
    key = words
      .slice(0, 4)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  } else if (words.length === 1) {
    key = words[0].slice(0, 4).toUpperCase();
  }

  key = key.replace(/^[^A-Z]+/, "");
  if (key.length < 2) key = `PRJ${key}`.slice(0, 4);
  return key.slice(0, 10);
};

// @desc   List accessible projects in a workspace
// @route  GET /api/workspaces/:workspaceId/projects
// @access Private (Workspace member)
export const getWorkspaceProjects = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const projects = await getAccessibleProjectsForWorkspace(
      access.workspace._id,
      req.user,
    );

    // Attach task counts per project
    const projectIds = projects.map((p) => p._id);
    const taskCounts = await Task.aggregate([
      { $match: { projectId: { $in: projectIds }, deletedAt: null } },
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(
      taskCounts.map((c) => [getIdString(c._id), c.count]),
    );

    const enriched = projects.map((p) => ({
      ...p,
      taskCount: countMap.get(getIdString(p._id)) || 0,
    }));

    res.json({ projects: enriched });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Create project in workspace
// @route  POST /api/workspaces/:workspaceId/projects
// @access Private (Workspace owner/admin/member)
export const createProject = async (req, res) => {
  try {
    const access = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!access.canCreateProject) {
      return res
        .status(403)
        .json({ message: "Guests cannot create projects in this workspace" });
    }

    const { name, key, description, icon, visibility = "workspace" } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res
        .status(400)
        .json({ message: "Project name must be at least 2 characters" });
    }
    if (name.trim().length > 100) {
      return res
        .status(400)
        .json({ message: "Project name must be at most 100 characters" });
    }
    if (!PROJECT_VISIBILITIES.includes(visibility)) {
      return res.status(400).json({
        message: `Visibility must be one of: ${PROJECT_VISIBILITIES.join(", ")}`,
      });
    }

    let finalKey =
      typeof key === "string" && key.trim()
        ? key.trim().toUpperCase()
        : generateProjectKey(name.trim());

    if (!KEY_REGEX.test(finalKey)) {
      return res.status(400).json({
        message:
          "Project key must be 2-10 uppercase letters/numbers starting with a letter (e.g. APP, WEB2)",
      });
    }

    const duplicateKey = await Project.exists({
      workspaceId: access.workspace._id,
      key: finalKey,
    });
    if (duplicateKey) {
      return res.status(409).json({
        message: `Project key "${finalKey}" already exists in this workspace`,
      });
    }

    const project = await Project.create({
      workspaceId: access.workspace._id,
      name: name.trim(),
      key: finalKey,
      description: typeof description === "string" ? description.trim() : "",
      icon:
        typeof icon === "string" && icon.trim()
          ? icon.trim().slice(0, 32)
          : "folder",
      visibility,
      createdBy: req.user._id,
    });

    await ProjectMember.create({
      projectId: project._id,
      workspaceId: access.workspace._id,
      userId: req.user._id,
      role: "admin",
    });

    res.status(201).json({
      message: "Project created successfully",
      project: {
        ...project.toObject(),
        myRole: "admin",
        taskCount: 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Get project details
// @route  GET /api/projects/:projectId
// @access Private (Project readable member)
export const getProjectById = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const taskCount = await Task.countDocuments({
      projectId: access.project._id,
      deletedAt: null,
    });

    res.json({
      project: {
        ...access.project.toObject(),
        myRole: access.effectiveRole,
        taskCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Update project settings
// @route  PATCH /api/projects/:projectId
// @access Private (Project admin or Workspace owner/admin)
export const updateProject = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can update project settings" });
    }

    const { name, description, icon, visibility } = req.body;
    const project = access.project;

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res
          .status(400)
          .json({ message: "Project name must be at least 2 characters" });
      }
      if (name.trim().length > 100) {
        return res
          .status(400)
          .json({ message: "Project name must be at most 100 characters" });
      }
      project.name = name.trim();
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length > 1000) {
        return res
          .status(400)
          .json({ message: "Description must be at most 1000 characters" });
      }
      project.description = description.trim();
    }
    if (icon !== undefined && typeof icon === "string" && icon.trim()) {
      project.icon = icon.trim().slice(0, 16);
    }
    if (visibility !== undefined) {
      if (!PROJECT_VISIBILITIES.includes(visibility)) {
        return res.status(400).json({
          message: `Visibility must be one of: ${PROJECT_VISIBILITIES.join(", ")}`,
        });
      }
      project.visibility = visibility;
    }

    await project.save();
    res.json({
      message: "Project updated successfully",
      project: {
        ...project.toObject(),
        myRole: access.effectiveRole,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Soft-delete project
// @route  DELETE /api/projects/:projectId
// @access Private (Project admin or Workspace owner/admin)
export const deleteProject = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can delete this project" });
    }

    access.project.deletedAt = new Date();
    await access.project.save();

    res.json({ message: "Project deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   List project members
// @route  GET /api/projects/:projectId/members
// @access Private (Project readable member)
export const getProjectMembers = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const explicitMembers = await ProjectMember.find({
      projectId: access.project._id,
    })
      .populate("userId", "username email profileImageUrl role")
      .sort({ createdAt: 1 })
      .lean();

    const formatted = explicitMembers
      .filter((m) => m.userId)
      .map((m) => ({
        _id: m._id,
        projectId: m.projectId,
        role: m.role,
        user: m.userId,
      }));

    res.json({ members: formatted });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Add or update a member in project (must be a workspace member)
// @route  POST /api/projects/:projectId/members
// @access Private (Project admin or Workspace owner/admin)
export const addProjectMember = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can manage project members" });
    }

    const { userId, role = "member" } = req.body;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: "Valid userId is required" });
    }
    if (!PROJECT_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Role must be one of: ${PROJECT_ROLES.join(", ")}`,
      });
    }

    const wsMember = await WorkspaceMember.findOne({
      workspaceId: access.project.workspaceId,
      userId,
    });
    if (!wsMember) {
      return res.status(400).json({
        message: "User must be a member of the workspace before joining a project",
      });
    }

    const member = await ProjectMember.findOneAndUpdate(
      { projectId: access.project._id, userId },
      {
        $set: {
          role,
          workspaceId: access.project.workspaceId,
        },
      },
      { upsert: true, new: true },
    ).populate("userId", "username email profileImageUrl role");

    res.status(201).json({
      message: "Project member saved successfully",
      member: {
        _id: member._id,
        projectId: member.projectId,
        role: member.role,
        user: member.userId,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Remove member from project
// @route  DELETE /api/projects/:projectId/members/:userId
// @access Private (Project admin or Workspace owner/admin)
export const removeProjectMember = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can remove project members" });
    }
    if (!isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const deleted = await ProjectMember.findOneAndDelete({
      projectId: access.project._id,
      userId: req.params.userId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Project member not found" });
    }

    res.json({ message: "Member removed from project" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
