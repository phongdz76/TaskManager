import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  getMyWorkspaces,
  createWorkspace,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  getWorkspaceMembers,
  addWorkspaceMember,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
  createWorkspaceInvite,
  getWorkspaceInvites,
  revokeWorkspaceInvite,
  acceptWorkspaceInvite,
} from "../controllers/workspaceController.js";
import {
  getWorkspaceProjects,
  createProject,
} from "../controllers/projectController.js";
import {
  getWorkspaceDocs,
  createDocument,
} from "../controllers/documentController.js";

const router = express.Router();

// Invite acceptance (must come before /:workspaceId)
router.post("/invites/:token/accept", protect, acceptWorkspaceInvite);

// Workspace CRUD
router.get("/", protect, getMyWorkspaces);
router.post("/", protect, createWorkspace);
router.get("/:workspaceId", protect, getWorkspaceById);
router.patch("/:workspaceId", protect, updateWorkspace);
router.delete("/:workspaceId", protect, deleteWorkspace);

// Workspace Members
router.get("/:workspaceId/members", protect, getWorkspaceMembers);
router.post("/:workspaceId/members", protect, addWorkspaceMember);
router.patch(
  "/:workspaceId/members/:userId",
  protect,
  updateWorkspaceMemberRole,
);
router.delete(
  "/:workspaceId/members/:userId",
  protect,
  removeWorkspaceMember,
);

// Workspace Invites
router.get("/:workspaceId/invites", protect, getWorkspaceInvites);
router.post("/:workspaceId/invites", protect, createWorkspaceInvite);
router.delete(
  "/:workspaceId/invites/:inviteId",
  protect,
  revokeWorkspaceInvite,
);

// Workspace Projects
router.get("/:workspaceId/projects", protect, getWorkspaceProjects);
router.post("/:workspaceId/projects", protect, createProject);

// Workspace Docs / Wiki
router.get("/:workspaceId/docs", protect, getWorkspaceDocs);
router.post("/:workspaceId/docs", protect, createDocument);

export default router;
