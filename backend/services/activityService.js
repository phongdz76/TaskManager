import IssueActivity from "../models/IssueActivity.js";

export const logActivity = async ({
  taskId,
  projectId = null,
  actorId,
  action,
  field = null,
  fromValue = null,
  toValue = null,
}) => {
  if (!taskId || !actorId || !action) return null;
  try {
    return await IssueActivity.create({
      taskId,
      projectId,
      actorId,
      action,
      field,
      fromValue,
      toValue,
    });
  } catch {
    return null;
  }
};

export const logActivities = async (entries = []) => {
  const valid = entries.filter((e) => e?.taskId && e?.actorId && e?.action);
  if (valid.length === 0) return [];
  try {
    return await IssueActivity.insertMany(valid);
  } catch {
    return [];
  }
};

export const getTaskActivities = async (taskId, limit = 50) => {
  return IssueActivity.find({ taskId })
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, 100))
    .populate("actorId", "username email profileImageUrl")
    .lean();
};
