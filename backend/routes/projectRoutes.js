import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
} from "../controllers/projectController.js";
import {
  getProjectSprints,
  createSprint,
} from "../controllers/sprintController.js";

const router = express.Router();

router.get("/:projectId", protect, getProjectById);
router.patch("/:projectId", protect, updateProject);
router.delete("/:projectId", protect, deleteProject);

router.get("/:projectId/members", protect, getProjectMembers);
router.post("/:projectId/members", protect, addProjectMember);
router.delete("/:projectId/members/:userId", protect, removeProjectMember);

router.get("/:projectId/sprints", protect, getProjectSprints);
router.post("/:projectId/sprints", protect, createSprint);

export default router;
