import mongoose from "mongoose";

export const INVITE_ROLES = ["admin", "member", "guest"];
export const INVITE_STATUSES = ["pending", "accepted", "revoked", "expired"];

const workspaceInviteSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: INVITE_ROLES,
      default: "member",
    },
    token: {
      type: String,
      required: true,
      unique: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: INVITE_STATUSES,
      default: "pending",
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

workspaceInviteSchema.index({ workspaceId: 1, email: 1, status: 1 });

const WorkspaceInvite = mongoose.model(
  "WorkspaceInvite",
  workspaceInviteSchema,
);
export default WorkspaceInvite;
