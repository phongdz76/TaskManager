import mongoose from "mongoose";

export const BLOCK_TYPES = [
  "paragraph",
  "heading1",
  "heading2",
  "bullet",
  "todo",
  "code",
  "callout",
  "image",
  "divider",
];

const blockSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: BLOCK_TYPES,
      default: "paragraph",
    },
    text: { type: String, default: "", maxlength: 10000 },
    checked: { type: Boolean, default: false },
  },
  { _id: false },
);

const versionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    blocks: [blockSchema],
    savedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    savedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const documentSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Untitled Page",
      maxlength: 200,
    },
    icon: {
      type: String,
      default: "file",
      maxlength: 32,
    },
    blocks: {
      type: [blockSchema],
      default: () => [{ id: "b-1", type: "paragraph", text: "", checked: false }],
    },
    linkedTaskIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    versions: {
      type: [versionSchema],
      default: [],
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true },
);

documentSchema.index({ workspaceId: 1, deletedAt: 1, updatedAt: -1 });

const Document = mongoose.model("Document", documentSchema);
export default Document;
