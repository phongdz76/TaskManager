import Sprint, { SPRINT_STATUSES } from "../models/Sprint.js";
import Task from "../models/Task.js";
import {
  getProjectAccess,
  isValidObjectId,
} from "../services/workspaceAccessService.js";

// @desc   List sprints in a project
// @route  GET /api/projects/:projectId/sprints
// @access Private
export const getProjectSprints = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canRead && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const sprints = await Sprint.find({ projectId: access.project._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ sprints });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Create sprint in a project
// @route  POST /api/projects/:projectId/sprints
// @access Private
export const createSprint = async (req, res) => {
  try {
    const access = await getProjectAccess(req.params.projectId, req.user);
    if (!access) {
      return res.status(404).json({ message: "Project not found" });
    }
    if (!access.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    const { name, goal = "", startDate = null, endDate = null } = req.body;
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res
        .status(400)
        .json({ message: "Sprint name must be at least 2 characters" });
    }

    const sprint = await Sprint.create({
      projectId: access.project._id,
      workspaceId: access.project.workspaceId,
      name: name.trim().slice(0, 100),
      goal: typeof goal === "string" ? goal.trim().slice(0, 500) : "",
      startDate: startDate || null,
      endDate: endDate || null,
      status: "planned",
      createdBy: req.user._id,
    });

    res.status(201).json({ message: "Sprint created", sprint });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Update sprint (rename, goal, dates, start/complete)
// @route  PATCH /api/sprints/:sprintId
// @access Private
export const updateSprint = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.sprintId)) {
      return res.status(400).json({ message: "Invalid sprint ID" });
    }

    const sprint = await Sprint.findById(req.params.sprintId);
    if (!sprint) {
      return res.status(404).json({ message: "Sprint not found" });
    }

    const access = await getProjectAccess(sprint.projectId, req.user);
    if (!access?.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    const { name, goal, status, startDate, endDate, moveUnfinishedToBacklog } =
      req.body;

    if (name !== undefined && typeof name === "string" && name.trim().length >= 2) {
      sprint.name = name.trim().slice(0, 100);
    }
    if (goal !== undefined && typeof goal === "string") {
      sprint.goal = goal.trim().slice(0, 500);
    }
    if (startDate !== undefined) sprint.startDate = startDate;
    if (endDate !== undefined) sprint.endDate = endDate;

    if (status !== undefined) {
      if (!SPRINT_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `Status must be one of: ${SPRINT_STATUSES.join(", ")}`,
        });
      }
      if (status === "active" && !sprint.startDate) {
        sprint.startDate = new Date();
      }
      if (status === "completed") {
        if (!sprint.endDate) sprint.endDate = new Date();
        if (moveUnfinishedToBacklog !== false) {
          await Task.updateMany(
            { sprintId: sprint._id, status: { $ne: "Completed" } },
            { $set: { sprintId: null } },
          );
        }
      }
      sprint.status = status;
    }

    await sprint.save();
    res.json({ message: "Sprint updated", sprint });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc   Delete sprint (returns its issues to backlog)
// @route  DELETE /api/sprints/:sprintId
// @access Private
export const deleteSprint = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.sprintId)) {
      return res.status(400).json({ message: "Invalid sprint ID" });
    }

    const sprint = await Sprint.findById(req.params.sprintId);
    if (!sprint) {
      return res.status(404).json({ message: "Sprint not found" });
    }

    const access = await getProjectAccess(sprint.projectId, req.user);
    if (!access?.canWrite) {
      return res.status(403).json({ message: "Access denied" });
    }

    await Task.updateMany(
      { sprintId: sprint._id },
      { $set: { sprintId: null } },
    );
    await Sprint.deleteOne({ _id: sprint._id });

    res.json({ message: "Sprint deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
