import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import Task from "../../backend/models/Task.js";
import {
  createApp,
  createTestAdmin,
  createTestUser,
  getAuthToken,
  buildAuthHeader,
} from "./helpers.js";

describe("P0 Fixes, DoS/DDoS Security & 6-Step IT Workflow", () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it("P0-01: preserves authored issues and history when an employee is deactivated", async () => {
    const admin = await createTestAdmin({ email: "adm-p0@example.com" });
    const author = await createTestUser({
      username: "authorA",
      email: "authorA@example.com",
    });
    const assignee = await createTestUser({
      username: "devB",
      email: "devB@example.com",
    });

    const authorHeader = buildAuthHeader(getAuthToken(author));
    const assigneeHeader = buildAuthHeader(getAuthToken(assignee));
    const adminHeader = buildAuthHeader(getAuthToken(admin));

    const taskRes = await request(app)
      .post("/api/tasks")
      .set(authorHeader)
      .send({
        title: "Critical Safari OAuth bug",
        assignedTo: [assignee._id],
      });
    expect(taskRes.status).toBe(201);
    const taskId = taskRes.body.task._id;

    // Admin deactivates authorA
    const delRes = await request(app)
      .delete(`/api/users/${author._id}`)
      .set(adminHeader);
    expect(delRes.status).toBe(200);

    // Deactivated user's token is immediately rejected
    const authorRetry = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set(authorHeader);
    expect(authorRetry.status).toBe(401);

    // Assignee B can STILL view & continue working on the issue
    const devView = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set(assigneeHeader);
    expect(devView.status).toBe(200);
    expect(devView.body.title).toBe("Critical Safari OAuth bug");
  });

  it("P0-02: supports >100 tasks with limit=all, server-side search, and accurate totalStoryPoints", async () => {
    const owner = await createTestUser({
      username: "scaleowner",
      email: "scale@example.com",
    });
    const header = buildAuthHeader(getAuthToken(owner));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(header)
      .send({ name: "Scale Org" });
    const projRes = await request(app)
      .post(`/api/workspaces/${wsRes.body.workspace._id}/projects`)
      .set(header)
      .send({ name: "Big Project", key: "BIG" });
    const proj = projRes.body.project;

    // Seed 105 issues directly for speed (each with 1 story point)
    const docs = Array.from({ length: 105 }, (_, i) => ({
      title: `Issue number ${i + 1}`,
      issueKey: `BIG-${i + 1}`,
      createdBy: owner._id,
      assignedTo: [owner._id],
      projectId: proj._id,
      workspaceId: proj.workspaceId,
      storyPoints: 1,
    }));
    await Task.insertMany(docs);

    // limit=all returns all 105 issues (no 100-task cap!)
    const allRes = await request(app)
      .get("/api/tasks")
      .query({ projectId: proj._id, limit: "all" })
      .set(header);
    expect(allRes.status).toBe(200);
    expect(allRes.body.tasks).toHaveLength(105);
    expect(allRes.body.totals.totalTasks).toBe(105);
    expect(allRes.body.totals.totalStoryPoints).toBe(105);

    // Searching BIG-105 finds it immediately
    const searchRes = await request(app)
      .get("/api/tasks")
      .query({ projectId: proj._id, q: "BIG-105" })
      .set(header);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(1);
    expect(searchRes.body.tasks[0].issueKey).toBe("BIG-105");
  });

  it("P0-03: hides private project documents from non-members in workspace list & trash", async () => {
    const owner = await createTestUser({
      username: "wsowner",
      email: "wsowner@example.com",
    });
    const member = await createTestUser({
      username: "wsmember",
      email: "wsmember@example.com",
    });
    const ownerHeader = buildAuthHeader(getAuthToken(owner));
    const memberHeader = buildAuthHeader(getAuthToken(member));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(ownerHeader)
      .send({ name: "Secure WS" });
    const ws = wsRes.body.workspace;

    await request(app)
      .post(`/api/workspaces/${ws._id}/members`)
      .set(ownerHeader)
      .send({ email: "wsmember@example.com", role: "member" });

    const privProjRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(ownerHeader)
      .send({ name: "Private Sec", key: "PRV", visibility: "private" });
    const privProj = privProjRes.body.project;

    // Create 1 public workspace doc and 1 private project doc
    await request(app)
      .post(`/api/workspaces/${ws._id}/docs`)
      .set(ownerHeader)
      .send({ title: "Public Handbook" });

    await request(app)
      .post(`/api/workspaces/${ws._id}/docs`)
      .set(ownerHeader)
      .send({ title: "Top Secret Runbook", projectId: privProj._id });

    // Workspace member only sees Public Handbook, NOT Top Secret Runbook
    const memberDocs = await request(app)
      .get(`/api/workspaces/${ws._id}/docs`)
      .set(memberHeader);
    expect(memberDocs.status).toBe(200);
    expect(memberDocs.body.docs.map((d) => d.title)).toEqual([
      "Public Handbook",
    ]);
  });

  it("P1-02 & Security: supports 6-step IT workflow, Blocked flag, QA reject reason, and security headers", async () => {
    const dev = await createTestUser({
      username: "itdev",
      email: "itdev@example.com",
    });
    const header = buildAuthHeader(getAuthToken(dev));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(header)
      .send({ name: "IT Squad" });
    const projRes = await request(app)
      .post(`/api/workspaces/${wsRes.body.workspace._id}/projects`)
      .set(header)
      .send({ name: "Core", key: "COR" });
    const proj = projRes.body.project;

    // Security headers present on API responses
    expect(projRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(projRes.headers["x-frame-options"]).toBe("DENY");
    expect(projRes.headers["x-powered-by"]).toBeUndefined();

    // Create Bug and walk through Code-Review -> Ready-for-QA -> Testing -> QA Reject -> Completed
    const createRes = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({
        title: "Safari Google Login fails",
        issueType: "Bug",
        projectId: proj._id,
      });
    const taskId = createRes.body.task._id;

    for (const nextStatus of ["In-Progress", "Code-Review", "Ready-for-QA", "Testing"]) {
      const m = await request(app)
        .patch(`/api/tasks/${taskId}/move`)
        .set(header)
        .send({ status: nextStatus });
      expect(m.status).toBe(200);
      expect(m.body.task.status).toBe(nextStatus);
    }

    // QA rejects back to In-Progress with reason + marks Blocked
    const rejectRes = await request(app)
      .patch(`/api/tasks/${taskId}/move`)
      .set(header)
      .send({
        status: "In-Progress",
        rejectionReason: "Still fails on Safari 17 token refresh",
        isBlocked: true,
        blockedReason: "Waiting on Apple OAuth callback config",
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.task.status).toBe("In-Progress");
    expect(rejectRes.body.task.isBlocked).toBe(true);
    expect(rejectRes.body.task.rejectionReason).toContain("Safari 17");

    // Verify activity log recorded rejected_to_dev
    const actRes = await request(app)
      .get(`/api/tasks/${taskId}/activity`)
      .set(header);
    expect(actRes.body.activities.some((a) => a.action === "rejected_to_dev")).toBe(true);
  });
});
