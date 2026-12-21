import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import {
  createApp,
  createTestUser,
  getAuthToken,
  buildAuthHeader,
} from "./helpers.js";

describe("Phase 2: Jira Issue Keys, Decoupled Workflow, Kanban Move, Activity & Search", () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it("auto-increments issueKey, decouples checklist from status, logs activity, and moves on Kanban", async () => {
    const owner = await createTestUser({
      username: "pmlead",
      email: "pmlead@example.com",
    });
    const header = buildAuthHeader(getAuthToken(owner));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(header)
      .send({ name: "Product Lab" });
    const ws = wsRes.body.workspace;

    const projRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(header)
      .send({ name: "Core App", key: "APP", visibility: "workspace" });
    const proj = projRes.body.project;

    // Create first issue (Bug) -> APP-1
    const t1Res = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({
        title: "Fix login redirect",
        issueType: "Bug",
        priority: "High",
        labels: ["auth", "urgent"],
        projectId: proj._id,
        todoChecklist: [{ text: "Reproduce bug", completed: false }],
      });

    expect(t1Res.status).toBe(201);
    const t1 = t1Res.body.task;
    expect(t1.issueKey).toBe("APP-1");
    expect(t1.issueType).toBe("Bug");
    expect(t1.labels).toEqual(["auth", "urgent"]);
    expect(t1.status).toBe("Pending");

    // Create second issue -> APP-2
    const t2Res = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({
        title: "Design onboarding flow",
        issueType: "Story",
        projectId: proj._id,
      });
    expect(t2Res.status).toBe(201);
    expect(t2Res.body.task.issueKey).toBe("APP-2");

    // Tick 100% of checklist on project issue -> progress = 100, status STAYS Pending (decoupled!)
    const checkRes = await request(app)
      .put(`/api/tasks/${t1._id}/todo`)
      .set(header)
      .send({ todoChecklist: [{ text: "Reproduce bug", completed: true }] });

    expect(checkRes.status).toBe(200);
    expect(checkRes.body.task.progress).toBe(100);
    expect(checkRes.body.task.status).toBe("Pending");

    // Move card on Kanban to In-Progress (even with 100% checklist!)
    const moveRes = await request(app)
      .patch(`/api/tasks/${t1._id}/move`)
      .set(header)
      .send({ status: "In-Progress", order: 2 });

    expect(moveRes.status).toBe(200);
    expect(moveRes.body.task.status).toBe("In-Progress");
    expect(moveRes.body.task.order).toBe(2);

    // Fetch Activity Log -> should include created, checklist_updated, status_changed
    const actRes = await request(app)
      .get(`/api/tasks/${t1._id}/activity`)
      .set(header);

    expect(actRes.status).toBe(200);
    const actions = actRes.body.activities.map((a) => a.action);
    expect(actions).toContain("created");
    expect(actions).toContain("checklist_updated");
    expect(actions).toContain("status_changed");
  });

  it("enforces RBAC in server-side search GET /api/tasks/search", async () => {
    const owner = await createTestUser({
      username: "secowner",
      email: "secowner@example.com",
    });
    const outsider = await createTestUser({
      username: "outsider",
      email: "outsider@example.com",
    });

    const ownerHeader = buildAuthHeader(getAuthToken(owner));
    const outsiderHeader = buildAuthHeader(getAuthToken(outsider));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(ownerHeader)
      .send({ name: "Vault Corp" });
    const ws = wsRes.body.workspace;

    const privProjRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(ownerHeader)
      .send({ name: "Secret Ops", key: "OPS", visibility: "private" });
    const privProj = privProjRes.body.project;

    await request(app)
      .post("/api/tasks")
      .set(ownerHeader)
      .send({
        title: "Quantum encryption migration",
        projectId: privProj._id,
      });

    // Owner finds it by issueKey or keyword
    const ownerSearch = await request(app)
      .get("/api/tasks/search")
      .query({ q: "OPS-1" })
      .set(ownerHeader);
    expect(ownerSearch.status).toBe(200);
    expect(ownerSearch.body.tasks).toHaveLength(1);
    expect(ownerSearch.body.tasks[0].issueKey).toBe("OPS-1");

    // Outsider gets empty results for private project task
    const outsiderSearch = await request(app)
      .get("/api/tasks/search")
      .query({ q: "Quantum" })
      .set(outsiderHeader);
    expect(outsiderSearch.status).toBe(200);
    expect(outsiderSearch.body.tasks).toHaveLength(0);
  });
});
