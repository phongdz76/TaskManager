import mongoose from "mongoose";

export const PROJECT_VISIBILITIES = ["workspace", "private"];

const projectSchema = new mongoose.Schema(
  {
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
    key: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 10,
      match: /^[A-Z][A-Z0-9]*$/,
    },
    description: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    icon: {
      type: String,
      default: "folder",
      maxlength: 32,
    },
    visibility: {
      type: String,
      enum: PROJECT_VISIBILITIES,
      default: "workspace",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    issueCounter: {
      type: Number,
      default: 0,
      min: 0,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

projectSchema.index({ workspaceId: 1, key: 1 }, { unique: true });

const Project = mongoose.model("Project", projectSchema);
export default Project;
