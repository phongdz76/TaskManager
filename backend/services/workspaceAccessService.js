import crypto from "node:crypto";
import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";

export const isValidObjectId = (id) =>
  Boolean(id && mongoose.Types.ObjectId.isValid(id));

export const getIdString = (value) =>
  value ? String(value?._id || value) : "";

export const slugify = (text = "") => {
  const normalized = String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return normalized || "workspace";
};

export const generateUniqueWorkspaceSlug = async (baseName) => {
  const base = slugify(baseName);
  let candidate = base;
  let attempt = 0;

  while (await Workspace.exists({ slug: candidate })) {
    attempt += 1;
    const suffix =
      attempt <= 5
        ? String(attempt)
        : crypto.randomBytes(2).toString("hex");
    candidate = `${base}-${suffix}`;
  }

  return candidate;
};

export const isWorkspaceAdminRole = (role) =>
  role === "owner" || role === "admin";

export const getWorkspaceAccess = async (workspaceIdOrSlug, user) => {
  if (!user) return null;

  const query = isValidObjectId(workspaceIdOrSlug)
    ? { _id: workspaceIdOrSlug, deletedAt: null }
    : { slug: String(workspaceIdOrSlug).toLowerCase(), deletedAt: null };

  const workspace = await Workspace.findOne(query);
  if (!workspace) return null;

  const membership = await WorkspaceMember.findOne({
    workspaceId: workspace._id,
    userId: user._id,
  });

  if (!membership) {
    return {
      workspace,
      membership: null,
      role: null,
      canRead: false,
      canCreateProject: false,
      canManageMembers: false,
      canManageWorkspace: false,
      isOwner: false,
    };
  }

  const role = membership.role;
  return {
    workspace,
    membership,
    role,
    canRead: true,
    canCreateProject: role === "owner" || role === "admin" || role === "member",
    canManageMembers: role === "owner" || role === "admin",
    canManageWorkspace: role === "owner" || role === "admin",
    isOwner: role === "owner",
  };
};

export const getProjectAccess = async (projectId, user) => {
  if (!user || !isValidObjectId(projectId)) return null;

  const project = await Project.findOne({ _id: projectId, deletedAt: null });
  if (!project) return null;

  const [workspaceMembership, projectMembership] = await Promise.all([
    WorkspaceMember.findOne({
      workspaceId: project.workspaceId,
      userId: user._id,
    }),
    ProjectMember.findOne({
      projectId: project._id,
      userId: user._id,
    }),
  ]);

  if (!workspaceMembership && !projectMembership) {
    return {
      project,
      workspaceMembership: null,
      projectMembership: null,
      effectiveRole: null,
      canRead: false,
      canWrite: false,
      canAdmin: false,
    };
  }

  const isWsAdmin = isWorkspaceAdminRole(workspaceMembership?.role);
  const isWsMember = workspaceMembership?.role === "member";

  let effectiveRole = null;

  if (project.visibility === "private") {
    if (projectMembership) {
      effectiveRole = projectMembership.role;
    } else if (isWsAdmin) {
      effectiveRole = "admin";
    }
  } else {
    // workspace visibility
    if (projectMembership) {
      effectiveRole = isWsAdmin ? "admin" : projectMembership.role;
    } else if (isWsAdmin) {
      effectiveRole = "admin";
    } else if (isWsMember) {
      effectiveRole = "member";
    }
    // workspace guests without explicit project membership cannot access
  }

  return {
    project,
    workspaceMembership,
    projectMembership,
    effectiveRole,
    canRead: Boolean(effectiveRole),
    canWrite: effectiveRole === "admin" || effectiveRole === "member",
    canAdmin: effectiveRole === "admin",
  };
};

export const getAccessibleProjectsForWorkspace = async (workspaceId, user) => {
  const wsMembership = await WorkspaceMember.findOne({
    workspaceId,
    userId: user._id,
  });

  const allProjects = await Project.find({
    workspaceId,
    deletedAt: null,
    archivedAt: null,
  })
    .sort({ createdAt: 1 })
    .lean();

  if (allProjects.length === 0) return [];

  const projectMemberships = await ProjectMember.find({
    workspaceId,
    userId: user._id,
  }).lean();

  const pmMap = new Map(
    projectMemberships.map((pm) => [getIdString(pm.projectId), pm.role]),
  );

  const isWsAdmin = isWorkspaceAdminRole(wsMembership?.role);
  const isWsMember = wsMembership?.role === "member";

  return allProjects
    .map((project) => {
      const explicitRole = pmMap.get(getIdString(project._id)) || null;
      let effectiveRole = null;

      if (project.visibility === "private") {
        if (explicitRole) effectiveRole = explicitRole;
        else if (isWsAdmin) effectiveRole = "admin";
      } else {
        if (explicitRole) {
          effectiveRole = isWsAdmin ? "admin" : explicitRole;
        } else if (isWsAdmin) {
          effectiveRole = "admin";
        } else if (isWsMember) {
          effectiveRole = "member";
        }
      }

      if (!effectiveRole) return null;
      return {
        ...project,
        myRole: effectiveRole,
      };
    })
    .filter(Boolean);
};

export const getAllAccessibleProjectIds = async (user) => {
  const [wsMemberships, projectMemberships] = await Promise.all([
    WorkspaceMember.find({ userId: user._id }).lean(),
    ProjectMember.find({ userId: user._id }).lean(),
  ]);

  const adminWsIds = wsMemberships
    .filter((m) => isWorkspaceAdminRole(m.role))
    .map((m) => m.workspaceId);

  const memberWsIds = wsMemberships
    .filter((m) => m.role === "member")
    .map((m) => m.workspaceId);

  const explicitProjectIds = projectMemberships.map((m) => m.projectId);

  const orConditions = [];
  if (adminWsIds.length > 0) {
    orConditions.push({ workspaceId: { $in: adminWsIds } });
  }
  if (memberWsIds.length > 0) {
    orConditions.push({
      workspaceId: { $in: memberWsIds },
      visibility: "workspace",
    });
  }
  if (explicitProjectIds.length > 0) {
    orConditions.push({ _id: { $in: explicitProjectIds } });
  }

  if (orConditions.length === 0) return [];

  const projects = await Project.find({
    deletedAt: null,
    $or: orConditions,
  })
    .select("_id")
    .lean();

  return projects.map((p) => p._id);
};

export const ensurePersonalWorkspace = async (user) => {
  const existingMembership = await WorkspaceMember.findOne({
    userId: user._id,
  }).lean();

  if (existingMembership) return null;

  const displayName = user.username || user.email?.split("@")[0] || "My";
  const name = `${displayName}'s Workspace`.slice(0, 100);
  const slug = await generateUniqueWorkspaceSlug(displayName);

  const workspace = await Workspace.create({
    name,
    slug,
    description: "Personal workspace",
    icon: "building",
    owner: user._id,
    isPersonal: true,
  });

  await WorkspaceMember.create({
    workspaceId: workspace._id,
    userId: user._id,
    role: "owner",
  });

  return workspace;
};

export const canUserAccessTask = async (task, user) => {
  if (!task || !user) return { allowed: false, canWrite: false, canAdmin: false };

  const userId = getIdString(user._id);
  const creatorId = getIdString(task.createdBy);
  const isCreator = creatorId === userId;
  const isAssigned = Array.isArray(task.assignedTo)
    ? task.assignedTo.some((a) => getIdString(a) === userId)
    : getIdString(task.assignedTo) === userId;
  const isSystemAdmin = user.role === "admin";

  // If task belongs to a project, check project RBAC first
  if (task.projectId) {
    const projectAccess = await getProjectAccess(task.projectId, user);
    if (projectAccess?.canRead) {
      return {
        allowed: true,
        canWrite: projectAccess.canWrite || isCreator || isAssigned,
        canAdmin: projectAccess.canAdmin || isCreator || isSystemAdmin,
        projectAccess,
      };
    }

    // System admin fallback for global oversight
    if (isSystemAdmin) {
      return { allowed: true, canWrite: true, canAdmin: true, projectAccess };
    }

    return { allowed: false, canWrite: false, canAdmin: false, projectAccess };
  }

  // Legacy task without projectId: preserve original behavior
  if (isSystemAdmin || isCreator || isAssigned) {
    return {
      allowed: true,
      canWrite: true,
      canAdmin: isSystemAdmin || isCreator,
    };
  }

  return { allowed: false, canWrite: false, canAdmin: false };
};
