import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import {
  createApp,
  createTestUser,
  getAuthToken,
  buildAuthHeader,
} from "./helpers.js";

describe("Phase 3 & 4: Docs/Wiki, Two-Way Links, Trash, Version History & Sprints", () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it("supports nested docs, version history restore, trash/restore, and two-way issue links", async () => {
    const owner = await createTestUser({
      username: "docowner",
      email: "docowner@example.com",
    });
    const header = buildAuthHeader(getAuthToken(owner));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(header)
      .send({ name: "Wiki Team" });
    const ws = wsRes.body.workspace;

    const projRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(header)
      .send({ name: "Platform", key: "PLT" });
    const proj = projRes.body.project;

    const taskRes = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({ title: "Implement OAuth", projectId: proj._id });
    const task = taskRes.body.task;

    // Create root doc
    const docRes = await request(app)
      .post(`/api/workspaces/${ws._id}/docs`)
      .set(header)
      .send({
        title: "Architecture Spec",
        blocks: [{ id: "b-1", type: "heading1", text: "v1 Overview" }],
      });
    expect(docRes.status).toBe(201);
    const doc = docRes.body.doc;

    // Create subpage
    const subRes = await request(app)
      .post(`/api/workspaces/${ws._id}/docs`)
      .set(header)
      .send({ title: "Auth Subpage", parentId: doc._id });
    expect(subRes.status).toBe(201);
    expect(String(subRes.body.doc.parentId)).toBe(String(doc._id));

    // Update doc with version snapshot
    const updateRes = await request(app)
      .patch(`/api/docs/${doc._id}`)
      .set(header)
      .send({
        title: "Architecture Spec v2",
        blocks: [{ id: "b-1", type: "heading1", text: "v2 Updated" }],
        saveVersion: true,
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.doc.versions).toHaveLength(1);
    const versionId = updateRes.body.doc.versions[0]._id;

    // Restore v1 snapshot
    const restoreVerRes = await request(app)
      .post(`/api/docs/${doc._id}/versions/${versionId}/restore`)
      .set(header);
    expect(restoreVerRes.status).toBe(200);
    expect(restoreVerRes.body.doc.title).toBe("Architecture Spec");

    // Link issue <-> doc and verify two-way query
    const linkRes = await request(app)
      .post(`/api/docs/${doc._id}/links`)
      .set(header)
      .send({ taskId: task._id });
    expect(linkRes.status).toBe(200);
    expect(linkRes.body.linkedTasks).toHaveLength(1);

    const byTaskRes = await request(app)
      .get(`/api/docs/by-task/${task._id}`)
      .set(header);
    expect(byTaskRes.status).toBe(200);
    expect(byTaskRes.body.docs).toHaveLength(1);
    expect(String(byTaskRes.body.docs[0]._id)).toBe(String(doc._id));

    // Move doc to Trash, verify it shows in ?trash=true, then restore
    const delRes = await request(app)
      .delete(`/api/docs/${doc._id}`)
      .set(header);
    expect(delRes.status).toBe(200);

    const trashList = await request(app)
      .get(`/api/workspaces/${ws._id}/docs`)
      .query({ trash: true })
      .set(header);
    expect(trashList.status).toBe(200);
    expect(trashList.body.docs.map((d) => String(d._id))).toContain(
      String(doc._id),
    );

    const restoreRes = await request(app)
      .post(`/api/docs/${doc._id}/restore`)
      .set(header);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.doc.deletedAt).toBeNull();
  });

  it("manages Sprint lifecycle and moves unfinished issues back to backlog on completion", async () => {
    const owner = await createTestUser({
      username: "scrumlead",
      email: "scrumlead@example.com",
    });
    const header = buildAuthHeader(getAuthToken(owner));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(header)
      .send({ name: "Scrum Studio" });
    const projRes = await request(app)
      .post(`/api/workspaces/${wsRes.body.workspace._id}/projects`)
      .set(header)
      .send({ name: "Mobile", key: "MOB" });
    const proj = projRes.body.project;

    const sprintRes = await request(app)
      .post(`/api/projects/${proj._id}/sprints`)
      .set(header)
      .send({ name: "Sprint 1", goal: "Ship MVP" });
    expect(sprintRes.status).toBe(201);
    const sprint = sprintRes.body.sprint;

    const tDone = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({
        title: "Completed story",
        projectId: proj._id,
        sprintId: sprint._id,
        storyPoints: 5,
      });
    const tOpen = await request(app)
      .post("/api/tasks")
      .set(header)
      .send({
        title: "Unfinished story",
        projectId: proj._id,
        sprintId: sprint._id,
        storyPoints: 3,
      });

    // Mark first task Completed
    await request(app)
      .patch(`/api/tasks/${tDone.body.task._id}/move`)
      .set(header)
      .send({ status: "Completed" });

    // Start & complete sprint
    await request(app)
      .patch(`/api/sprints/${sprint._id}`)
      .set(header)
      .send({ status: "active" });

    const completeRes = await request(app)
      .patch(`/api/sprints/${sprint._id}`)
      .set(header)
      .send({ status: "completed", moveUnfinishedToBacklog: true });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.sprint.status).toBe("completed");

    // Unfinished task should be back in backlog (sprintId === null)
    const openDetail = await request(app)
      .get(`/api/tasks/${tOpen.body.task._id}`)
      .set(header);
    expect(openDetail.body.sprintId).toBeNull();

    // Completed task remains associated with the completed sprint
    const doneDetail = await request(app)
      .get(`/api/tasks/${tDone.body.task._id}`)
      .set(header);
    expect(String(doneDetail.body.sprintId)).toBe(String(sprint._id));
  });
});
