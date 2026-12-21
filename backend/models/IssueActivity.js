import mongoose from "mongoose";

const issueActivitySchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    field: {
      type: String,
      default: null,
    },
    fromValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    toValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true },
);

issueActivitySchema.index({ taskId: 1, createdAt: -1 });

const IssueActivity = mongoose.model("IssueActivity", issueActivitySchema);
export default IssueActivity;
