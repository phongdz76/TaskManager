import crypto from "node:crypto";
import Document, { BLOCK_TYPES } from "../models/Document.js";
import Task from "../models/Task.js";
import {
  canUserAccessTask,
  getAccessibleProjectsForWorkspace,
  getIdString,
  getProjectAccess,
  getWorkspaceAccess,
  isValidObjectId,
} from "../services/workspaceAccessService.js";

const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeBlocks = (blocks) => {
  if (!Array.isArray(blocks)) return { error: "blocks must be an array" };
  if (blocks.length > 300) return { error: "Maximum 300 blocks per page" };

  const normalized = blocks.map((b, idx) => ({
    id:
      typeof b?.id === "string" && b.id.trim()
        ? b.id.trim().slice(0, 64)
        : `b-${idx + 1}-${crypto.randomBytes(2).toString("hex")}`,
    type: BLOCK_TYPES.includes(b?.type) ? b.type : "paragraph",
    text: typeof b?.text === "string" ? b.text.slice(0, 10000) : "",
    checked: Boolean(b?.checked),
  }));

  return { normalized };
};

const getDocAccess = async (doc, user) => {
  if (!doc || !user) return { canRead: false, canWrite: false };
  if (doc.projectId) {
    const projAccess = await getProjectAccess(doc.projectId, user);
    return {
      canRead: Boolean(projAccess?.canRead || user.role === "admin"),
      canWrite: Boolean(projAccess?.canWrite || user.role === "admin"),
    };
  }
  const wsAccess = await getWorkspaceAccess(doc.workspaceId, user);
  if (!wsAccess?.canRead) {
    return {
      canRead: user.role === "admin",
      canWrite: user.role === "admin",
    };
  }
  return {
    canRead: true,
    canWrite: wsAccess.role !== "guest",
  };
};

// @desc   List documents in workspace (or Trash when ?trash=true)
// @route  GET /api/workspaces/:workspaceId/docs
// @access Private
export const getWorkspaceDocs = async (req, res) => {
  try {
    const wsAccess = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!wsAccess) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!wsAccess.canRead && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const isTrash = req.query.trash === "true";
    const andConditions = [
      {
        workspaceId: wsAccess.workspace._id,
        deletedAt: isTrash ? { $ne: null } : null,
      },
    ];

    if (req.query.projectId) {
      if (!isValidObjectId(req.query.projectId)) {
        return res.status(400).json({ message: "Invalid projectId" });
      }
      const projAccess = await getProjectAccess(req.query.projectId, req.user);
      if (!projAccess || (!projAccess.canRead && req.user.role !== "admin")) {
        return res.status(403).json({ message: "Access denied" });
      }
      andConditions.push({ projectId: projAccess.project._id });
    } else if (req.user.role !== "admin") {
      // P0-03: Enforce unified document RBAC — never leak private project doc titles/links
      const accessibleProjects = await getAccessibleProjectsForWorkspace(
        wsAccess.workspace._id,
        req.user,
      );
      const accessibleProjectIds = accessibleProjects.map((p) => p._id);
      andConditions.push({
        $or: [
          { projectId: null },
          ...(accessibleProjectIds.length > 0
            ? [{ projectId: { $in: accessibleProjectIds } }]
            : []),
        ],
      });
    }

    if (req.query.q && typeof req.query.q === "string" && req.query.q.trim()) {
      const safeQ = req.query.q.trim().slice(0, 100);
      const regex = new RegExp(escapeRegex(safeQ), "i");
      andConditions.push({
        $or: [{ title: regex }, { "blocks.text": regex }],
      });
    }

    const filter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

    const docs = await Document.find(filter)
      .select(
        "title icon workspaceId projectId parentId linkedTaskIds createdBy updatedBy deletedAt createdAt updatedAt",
      )
      .populate("createdBy", "username email")
      .populate("updatedBy", "username email")
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ docs });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Create a new document (or subpage) in workspace
// @route  POST /api/workspaces/:workspaceId/docs
// @access Private
export const createDocument = async (req, res) => {
  try {
    const wsAccess = await getWorkspaceAccess(req.params.workspaceId, req.user);
    if (!wsAccess) {
      return res.status(404).json({ message: "Workspace not found" });
    }
    if (!wsAccess.canRead || wsAccess.role === "guest") {
      return res
        .status(403)
        .json({ message: "Access denied. Cannot create documents." });
    }

    const { title, icon, projectId, parentId, blocks } = req.body;

    let resolvedProjectId = null;
    if (projectId) {
      if (!isValidObjectId(projectId)) {
        return res.status(400).json({ message: "Invalid projectId" });
      }
      const projAccess = await getProjectAccess(projectId, req.user);
      if (!projAccess || !projAccess.canWrite) {
        return res.status(403).json({ message: "Cannot create doc in this project" });
      }
      resolvedProjectId = projAccess.project._id;
    }

    let resolvedParentId = null;
    if (parentId) {
      if (!isValidObjectId(parentId)) {
        return res.status(400).json({ message: "Invalid parentId" });
      }
      const parentDoc = await Document.findOne({
        _id: parentId,
        workspaceId: wsAccess.workspace._id,
        deletedAt: null,
      });
      if (!parentDoc) {
        return res.status(404).json({ message: "Parent page not found" });
      }
      resolvedParentId = parentDoc._id;
      if (!resolvedProjectId && parentDoc.projectId) {
        resolvedProjectId = parentDoc.projectId;
      }
    }

    let normalizedBlocks = [
      { id: "b-1", type: "paragraph", text: "", checked: false },
    ];
    if (blocks !== undefined) {
      const result = normalizeBlocks(blocks);
      if (result.error) {
        return res.status(400).json({ message: result.error });
      }
      normalizedBlocks = result.normalized;
    }

    const doc = await Document.create({
      workspaceId: wsAccess.workspace._id,
      projectId: resolvedProjectId,
      parentId: resolvedParentId,
      title:
        typeof title === "string" && title.trim()
          ? title.trim().slice(0, 200)
          : "Untitled Page",
      icon:
        typeof icon === "string" && icon.trim()
          ? icon.trim().slice(0, 32)
          : "file",
      blocks: normalizedBlocks,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    res.status(201).json({ message: "Document created", doc });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Get document by ID (with child pages & linked issues)
// @route  GET /api/docs/:docId
// @access Private
export const getDocumentById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.docId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const doc = await Document.findById(req.params.docId)
      .populate("createdBy", "username email")
      .populate("updatedBy", "username email")
      .populate("parentId", "title icon")
      .populate("versions.savedBy", "username email")
      .populate({
        path: "linkedTaskIds",
        select: "title issueKey issueType status priority projectId workspaceId",
        populate: { path: "projectId", select: "name key" },
      });

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canRead) {
      return res.status(403).json({ message: "Access denied" });
    }

    const rawChildren = await Document.find({
      parentId: doc._id,
      deletedAt: null,
    })
      .select("title icon workspaceId projectId updatedAt")
      .sort({ createdAt: 1 })
      .lean();

    const children = [];
    for (const child of rawChildren) {
      const childAccess = await getDocAccess(child, req.user);
      if (childAccess.canRead) children.push(child);
    }

    res.json({
      doc,
      children,
      canWrite: access.canWrite,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Update document content/title (optionally save version snapshot)
// @route  PATCH /api/docs/:docId
// @access Private
export const updateDocument = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.docId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const doc = await Document.findById(req.params.docId);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    const { title, icon, blocks, saveVersion } = req.body;

    if (saveVersion) {
      doc.versions.unshift({
        title: doc.title,
        blocks: doc.blocks,
        savedBy: req.user._id,
        savedAt: new Date(),
      });
      if (doc.versions.length > 20) {
        doc.versions = doc.versions.slice(0, 20);
      }
    }

    if (title !== undefined) {
      doc.title =
        typeof title === "string" && title.trim()
          ? title.trim().slice(0, 200)
          : "Untitled Page";
    }
    if (icon !== undefined && typeof icon === "string" && icon.trim()) {
      doc.icon = icon.trim().slice(0, 32);
    }
    if (blocks !== undefined) {
      const result = normalizeBlocks(blocks);
      if (result.error) {
        return res.status(400).json({ message: result.error });
      }
      doc.blocks = result.normalized;
    }

    doc.updatedBy = req.user._id;
    await doc.save();

    res.json({ message: "Document updated", doc });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Soft-delete document to Trash (or permanent delete if ?permanent=true)
// @route  DELETE /api/docs/:docId
// @access Private
export const deleteDocument = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.docId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const doc = await Document.findById(req.params.docId);
    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (req.query.permanent === "true") {
      await Document.deleteOne({ _id: doc._id });
      return res.json({ message: "Document permanently deleted" });
    }

    doc.deletedAt = new Date();
    doc.updatedBy = req.user._id;
    await doc.save();

    res.json({ message: "Document moved to trash" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Restore soft-deleted document from Trash
// @route  POST /api/docs/:docId/restore
// @access Private
export const restoreDocument = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.docId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const doc = await Document.findById(req.params.docId);
    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    doc.deletedAt = null;
    doc.updatedBy = req.user._id;
    await doc.save();

    res.json({ message: "Document restored", doc });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Restore a saved version snapshot of a document
// @route  POST /api/docs/:docId/versions/:versionId/restore
// @access Private
export const restoreDocumentVersion = async (req, res) => {
  try {
    if (
      !isValidObjectId(req.params.docId) ||
      !isValidObjectId(req.params.versionId)
    ) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const doc = await Document.findById(req.params.docId);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    const version = doc.versions.id(req.params.versionId);
    if (!version) {
      return res.status(404).json({ message: "Version not found" });
    }

    // Save current state before restoring
    doc.versions.unshift({
      title: doc.title,
      blocks: doc.blocks,
      savedBy: req.user._id,
      savedAt: new Date(),
    });
    if (doc.versions.length > 20) {
      doc.versions = doc.versions.slice(0, 20);
    }

    doc.title = version.title;
    doc.blocks = version.blocks;
    doc.updatedBy = req.user._id;
    await doc.save();

    res.json({ message: "Version restored", doc });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Link a Task/Issue to a Document (two-way reference)
// @route  POST /api/docs/:docId/links
// @access Private
export const linkTaskToDocument = async (req, res) => {
  try {
    const { taskId } = req.body;
    if (!isValidObjectId(req.params.docId) || !isValidObjectId(taskId)) {
      return res.status(400).json({ message: "Invalid document or task ID" });
    }

    const [doc, task] = await Promise.all([
      Document.findById(req.params.docId),
      Task.findById(taskId),
    ]);

    if (!doc || doc.deletedAt) {
      return res.status(404).json({ message: "Document not found" });
    }
    if (!task || task.deletedAt) {
      return res.status(404).json({ message: "Task not found" });
    }

    const [docAccess, taskAccess] = await Promise.all([
      getDocAccess(doc, req.user),
      canUserAccessTask(task, req.user),
    ]);

    if (!docAccess.canWrite || !taskAccess.allowed) {
      return res.status(403).json({ message: "Access denied" });
    }

    const exists = doc.linkedTaskIds.some(
      (id) => getIdString(id) === getIdString(task._id),
    );
    if (!exists) {
      doc.linkedTaskIds.push(task._id);
      await doc.save();
    }

    const populated = await Document.findById(doc._id).populate({
      path: "linkedTaskIds",
      select: "title issueKey issueType status priority projectId workspaceId",
      populate: { path: "projectId", select: "name key" },
    });

    res.json({
      message: "Issue linked to document",
      linkedTasks: populated.linkedTaskIds,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Unlink a Task/Issue from a Document
// @route  DELETE /api/docs/:docId/links/:taskId
// @access Private
export const unlinkTaskFromDocument = async (req, res) => {
  try {
    if (
      !isValidObjectId(req.params.docId) ||
      !isValidObjectId(req.params.taskId)
    ) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const doc = await Document.findById(req.params.docId);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ message: "Document not found" });
    }

    const access = await getDocAccess(doc, req.user);
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    doc.linkedTaskIds = doc.linkedTaskIds.filter(
      (id) => getIdString(id) !== getIdString(req.params.taskId),
    );
    await doc.save();

    res.json({ message: "Issue unlinked from document" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Get all Documents linked to a specific Task/Issue
// @route  GET /api/docs/by-task/:taskId
// @access Private
export const getDocumentsByTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const access = await canUserAccessTask(task, req.user);
    if (!access.allowed) {
      return res.status(403).json({ message: "Access denied" });
    }

    const rawDocs = await Document.find({
      linkedTaskIds: task._id,
      deletedAt: null,
    })
      .select("title icon workspaceId projectId updatedAt")
      .populate("workspaceId", "name slug")
      .sort({ updatedAt: -1 })
      .lean();

    const docs = [];
    for (const d of rawDocs) {
      const docAccess = await getDocAccess(
        { workspaceId: d.workspaceId?._id || d.workspaceId, projectId: d.projectId },
        req.user,
      );
      if (docAccess.canRead) docs.push(d);
    }

    res.json({ docs });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
