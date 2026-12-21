import Task from "../models/Task.js";
import { syncUserChats } from "../services/chatLifecycleService.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import { buildWorkspaceTeamMembersSummary } from "../utils/teamMembersSummary.js";
import { createNotification } from "./notificationController.js";

// @desc    Get all users for task assignment (any authenticated user)
// @route   GET /api/users/assignable
// @access  Private
export const getAssignableUsers = async (req, res) => {
  try {
    const users = await User.find().select(
      "_id username email profileImageUrl role",
    );
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get team members who share tasks with current user
// @route   GET /api/users/team-members-summary
// @access  Private
export const getTeamMembersSummary = async (req, res) => {
  try {
    const teamMembers = await buildWorkspaceTeamMembersSummary(req.user._id);
    res.json({ teamMembers });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const users = await User.find({ role: "user" }).select(
      "-password -googleId",
    );
    const usersWithTaskCount = await Promise.all(
      users.map(async (user) => {
        const userTaskFilter = {
          $or: [{ assignedTo: user._id }, { createdBy: user._id }],
        };

        const pendingTasks = await Task.countDocuments({
          ...userTaskFilter,
          status: "Pending",
        });
        const inProgressTasks = await Task.countDocuments({
          ...userTaskFilter,
          status: { $in: ["In-Progress", "In Progress"] },
        });
        const completedTasks = await Task.countDocuments({
          ...userTaskFilter,
          status: "Completed",
        });
        return {
          ...user._doc,
          pendingTasks,
          inProgressTasks,
          completedTasks,
        };
      }),
    );
    res.json(usersWithTaskCount);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all admins (admin only)
// @route   GET /api/users/admins
// @access  Private/Admin
export const getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: "admin" }).select(
      "-password -googleId",
    );
    const adminsWithTaskCount = await Promise.all(
      admins.map(async (admin) => {
        const adminTaskFilter = {
          $or: [{ assignedTo: admin._id }, { createdBy: admin._id }],
        };

        const pendingTasks = await Task.countDocuments({
          ...adminTaskFilter,
          status: "Pending",
        });
        const inProgressTasks = await Task.countDocuments({
          ...adminTaskFilter,
          status: { $in: ["In-Progress", "In Progress"] },
        });
        const completedTasks = await Task.countDocuments({
          ...adminTaskFilter,
          status: "Completed",
        });
        return {
          ...admin._doc,
          pendingTasks,
          inProgressTasks,
          completedTasks,
        };
      }),
    );
    res.json(adminsWithTaskCount);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get user by ID (admin or self)
// @route   GET /api/users/:id
// @access  Private
export const getUserById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const isAdmin = req.user?.role === "admin";
    const isSelf = req.user?._id?.toString() === req.params.id;
    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: "Access denied" });
    }

    const user = await User.findById(req.params.id).select(
      "-password -googleId",
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update user role (admin only)
// @route   PATCH /api/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent editing another admin's role
    if (
      user.role === "admin" &&
      req.user._id.toString() !== user._id.toString()
    ) {
      return res.status(403).json({ message: "Cannot edit other admins" });
    }

    user.role = role;
    await user.save();
    await syncUserChats(user._id);

    if (role === "admin") {
      await createNotification(
        user._id,
        `You have been granted admin privileges`,
        "admin_granted",
        user._id,
      );
      await createNotification(
        req.user._id,
        `Admin privileges granted to user ${user.username}`,
        "admin_granted",
        user._id,
      );
    }

    res.status(200).json({ message: "User role updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Delete user (admin only)
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent deleting admins
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot delete admin accounts" });
    }

    // P0-01: Soft-deactivate user instead of hard-deleting tasks they created,
    // preserving full issue history, authorship, and project totals.
    const { reassignTo } = req.body || {};
    const affectedTasks = await Task.find({
      $or: [{ createdBy: user._id }, { assignedTo: user._id }],
    }).select("_id");

    // Optionally transfer open assigned tasks to another active user
    if (reassignTo && mongoose.isValidObjectId(reassignTo)) {
      const targetUser = await User.findOne({
        _id: reassignTo,
        isActive: { $ne: false },
      });
      if (targetUser) {
        await Task.updateMany(
          { assignedTo: user._id, status: { $ne: "Completed" } },
          { $addToSet: { assignedTo: targetUser._id } },
        );
      }
    }

    // Remove deactivated user from open task assignees while keeping createdBy & history intact
    await Task.updateMany(
      { assignedTo: user._id, status: { $ne: "Completed" } },
      { $pull: { assignedTo: user._id } },
    );

    user.isActive = false;
    user.deactivatedAt = new Date();
    await user.save();

    await syncUserChats(user._id, {
      deleted: true,
      taskIds: affectedTasks.map((task) => task._id),
    });

    await createNotification(
      req.user._id,
      `User ${user.username} deactivated successfully (issue history preserved)`,
      "user_deleted",
    );

    res.status(200).json({
      message: "User deactivated successfully; authored issues preserved",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export default {
  getUsers,
  getUserById,
  getAdmins,
  getAssignableUsers,
  getTeamMembersSummary,
  updateUserRole,
  deleteUser,
};
