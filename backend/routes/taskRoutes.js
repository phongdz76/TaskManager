import express from "express";
import { protect, adminOnly } from "../middlewares/authMiddleware.js";
import { searchRateLimiter } from "../middlewares/securityMiddleware.js";

import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  updateTaskChecklist,
  getDashboardData,
  getUserDashboardData,
  togglePinTask,
  moveTask,
  getTaskActivity,
  searchTasks,
} from "../controllers/taskController.js";
const router = express.Router();

// Task Management Routes
router.get("/dashboard-data", protect, adminOnly, getDashboardData); // Get dashboard data (admin)
router.get("/user-dashboard-data", protect, getUserDashboardData); // Get dashboard data (user)
router.get("/search", protect, searchRateLimiter, searchTasks); // Server-side search across permitted tasks
router.get("/", protect, getTasks); // Get all tasks (admin) or assigned/created tasks (user)
router.get("/:id", protect, getTaskById); // Get task by ID (admin, assigned user, or creator)
router.get("/:id/activity", protect, getTaskActivity); // Get task activity history
router.post("/", protect, createTask); // Create new task (all authenticated users)
router.put("/:id", protect, updateTask); // Update task (admin or creator)
router.delete("/:id", protect, deleteTask); // Delete task (admin or creator)
router.put("/:id/status", protect, updateTaskStatus); // Update task status (admin, assigned user, or creator)
router.patch("/:id/move", protect, moveTask); // Move task on Kanban board
router.put("/:id/todo", protect, updateTaskChecklist); // Update task checklist (admin, assigned user, or creator)
router.patch("/:id/pin", protect, togglePinTask); // Toggle task pin status

export default router;
