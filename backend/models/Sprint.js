import mongoose from "mongoose";

export const SPRINT_STATUSES = ["planned", "active", "completed"];

const sprintSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    goal: {
      type: String,
      default: "",
      maxlength: 500,
    },
    status: {
      type: String,
      enum: SPRINT_STATUSES,
      default: "planned",
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

sprintSchema.index({ projectId: 1, status: 1, createdAt: -1 });

const Sprint = mongoose.model("Sprint", sprintSchema);
export default Sprint;
