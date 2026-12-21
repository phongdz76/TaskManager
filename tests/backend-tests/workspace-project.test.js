import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import {
  createApp,
  createTestUser,
  getAuthToken,
  buildAuthHeader,
} from "./helpers.js";

describe("Workspace, Project & RBAC API", () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it("auto-creates a personal workspace on first GET /api/workspaces", async () => {
    const user = await createTestUser({
      username: "alice",
      email: "alice@example.com",
    });
    const token = getAuthToken(user);

    const res = await request(app)
      .get("/api/workspaces")
      .set(buildAuthHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.workspaces).toHaveLength(1);
    expect(res.body.workspaces[0].isPersonal).toBe(true);
    expect(res.body.workspaces[0].myRole).toBe("owner");
  });

  it("supports workspace CRUD, member management, and invite acceptance", async () => {
    const owner = await createTestUser({
      username: "owner",
      email: "owner@example.com",
    });
    const member = await createTestUser({
      username: "bob",
      email: "bob@example.com",
    });
    const outsider = await createTestUser({
      username: "eve",
      email: "eve@example.com",
    });

    const ownerHeader = buildAuthHeader(getAuthToken(owner));
    const memberHeader = buildAuthHeader(getAuthToken(member));
    const outsiderHeader = buildAuthHeader(getAuthToken(outsider));

    // Create workspace
    const createRes = await request(app)
      .post("/api/workspaces")
      .set(ownerHeader)
      .send({ name: "Engineering Team", description: "Core product team" });

    expect(createRes.status).toBe(201);
    const ws = createRes.body.workspace;
    expect(ws.slug).toBe("engineering-team");
    expect(ws.myRole).toBe("owner");

    // Outsider cannot read workspace
    const deniedRes = await request(app)
      .get(`/api/workspaces/${ws._id}`)
      .set(outsiderHeader);
    expect(deniedRes.status).toBe(403);

    // Owner creates an invite for bob
    const inviteRes = await request(app)
      .post(`/api/workspaces/${ws._id}/invites`)
      .set(ownerHeader)
      .send({ email: "bob@example.com", role: "member" });
    expect(inviteRes.status).toBe(201);
    const inviteToken = inviteRes.body.invite.token;

    // Wrong user cannot accept bob's invite
    const wrongAccept = await request(app)
      .post(`/api/workspaces/invites/${inviteToken}/accept`)
      .set(outsiderHeader);
    expect(wrongAccept.status).toBe(403);

    // Bob accepts invite
    const acceptRes = await request(app)
      .post(`/api/workspaces/invites/${inviteToken}/accept`)
      .set(memberHeader);
    expect(acceptRes.status).toBe(200);

    // Bob can now read workspace, but cannot update settings
    const bobGet = await request(app)
      .get(`/api/workspaces/${ws._id}`)
      .set(memberHeader);
    expect(bobGet.status).toBe(200);
    expect(bobGet.body.workspace.myRole).toBe("member");

    const bobPatch = await request(app)
      .patch(`/api/workspaces/${ws._id}`)
      .set(memberHeader)
      .send({ name: "Hijacked" });
    expect(bobPatch.status).toBe(403);
  });

  it("enforces public vs private project visibility and viewer/member RBAC on tasks", async () => {
    const owner = await createTestUser({
      username: "lead",
      email: "lead@example.com",
    });
    const colleague = await createTestUser({
      username: "dev",
      email: "dev@example.com",
    });

    const ownerHeader = buildAuthHeader(getAuthToken(owner));
    const devHeader = buildAuthHeader(getAuthToken(colleague));

    const wsRes = await request(app)
      .post("/api/workspaces")
      .set(ownerHeader)
      .send({ name: "Acme Corp" });
    const ws = wsRes.body.workspace;

    // Add dev as workspace member
    await request(app)
      .post(`/api/workspaces/${ws._id}/members`)
      .set(ownerHeader)
      .send({ email: "dev@example.com", role: "member" });

    // Create a workspace-visible project and a private project
    const pubProjRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(ownerHeader)
      .send({ name: "Web App", key: "WEB", visibility: "workspace" });
    expect(pubProjRes.status).toBe(201);
    const pubProj = pubProjRes.body.project;

    const privProjRes = await request(app)
      .post(`/api/workspaces/${ws._id}/projects`)
      .set(ownerHeader)
      .send({ name: "Security Audit", key: "SEC", visibility: "private" });
    expect(privProjRes.status).toBe(201);
    const privProj = privProjRes.body.project;

    // Dev only sees WEB, not SEC
    const devProjectsRes = await request(app)
      .get(`/api/workspaces/${ws._id}/projects`)
      .set(devHeader);
    expect(devProjectsRes.status).toBe(200);
    expect(devProjectsRes.body.projects.map((p) => p.key)).toEqual(["WEB"]);

    // Owner creates a task in SEC
    const secTaskRes = await request(app)
      .post("/api/tasks")
      .set(ownerHeader)
      .send({
        title: "Rotate production keys",
        priority: "High",
        projectId: privProj._id,
      });
    expect(secTaskRes.status).toBe(201);
    const secTask = secTaskRes.body.task;
    expect(String(secTask.projectId)).toBe(String(privProj._id));
    expect(String(secTask.workspaceId)).toBe(String(ws._id));

    // Dev cannot view SEC tasks yet
    const blockedList = await request(app)
      .get("/api/tasks")
      .query({ projectId: privProj._id })
      .set(devHeader);
    expect(blockedList.status).toBe(403);

    const blockedDetail = await request(app)
      .get(`/api/tasks/${secTask._id}`)
      .set(devHeader);
    expect(blockedDetail.status).toBe(403);

    // Owner adds dev to SEC as viewer
    const addViewer = await request(app)
      .post(`/api/projects/${privProj._id}/members`)
      .set(ownerHeader)
      .send({ userId: colleague._id, role: "viewer" });
    expect(addViewer.status).toBe(201);

    // Viewer can read SEC tasks
    const viewerList = await request(app)
      .get("/api/tasks")
      .query({ projectId: privProj._id })
      .set(devHeader);
    expect(viewerList.status).toBe(200);
    expect(viewerList.body.tasks).toHaveLength(1);

    // Viewer CANNOT create tasks or change status in SEC
    const viewerCreate = await request(app)
      .post("/api/tasks")
      .set(devHeader)
      .send({ title: "Unauthorized task", projectId: privProj._id });
    expect(viewerCreate.status).toBe(403);

    const viewerStatus = await request(app)
      .put(`/api/tasks/${secTask._id}/status`)
      .set(devHeader)
      .send({ status: "In-Progress" });
    expect(viewerStatus.status).toBe(403);

    // Upgrade dev to member -> can now update status and create tasks in SEC
    await request(app)
      .post(`/api/projects/${privProj._id}/members`)
      .set(ownerHeader)
      .send({ userId: colleague._id, role: "member" });

    const memberStatus = await request(app)
      .put(`/api/tasks/${secTask._id}/status`)
      .set(devHeader)
      .send({ status: "In-Progress" });
    expect(memberStatus.status).toBe(200);
    expect(memberStatus.body.task.status).toBe("In-Progress");

    // Verify public project task listing works for workspace member
    const pubTaskRes = await request(app)
      .post("/api/tasks")
      .set(devHeader)
      .send({ title: "Build Kanban Header", projectId: pubProj._id });
    expect(pubTaskRes.status).toBe(201);
  });
});
