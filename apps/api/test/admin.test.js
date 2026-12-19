import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createAdminRouter } from "../src/admin.js";

const secret = "integration-test-secret-that-is-longer-than-thirty-two-characters";
const originalEnv = {
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_TOKEN_SECRET: process.env.ADMIN_TOKEN_SECRET
};

function makePool() {
  const rows = new Map();
  const facilities = new Map();
  return {
    rows,
    facilities,
    async query(sql, values = []) {
      if (sql.startsWith("SELECT f.*, l.name AS location_name")) {
        const result = [...facilities.values()].map((item) => ({
          ...item,
          location_name: rows.get(item.location_id)?.name || null
        }));
        return { rows: result, rowCount: result.length };
      }
      if (sql.startsWith("INSERT INTO facilities")) {
        const [id, location_id, category, name, description, address, contact_phone, verification_status, source_url] = values;
        const row = { id, location_id, category, name, description, address, contact_phone, verification_status, source_url,
          verified_at: verification_status === "VERIFIED" ? new Date().toISOString() : null,
          created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        facilities.set(id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (sql.startsWith("UPDATE facilities")) {
        const [id, location_id, category, name, description, address, contact_phone, verification_status, source_url] = values;
        if (!facilities.has(id)) return { rows: [], rowCount: 0 };
        const previous = facilities.get(id);
        const row = { ...previous, location_id, category, name, description, address, contact_phone, verification_status, source_url,
          verified_at: verification_status === "VERIFIED" ? (previous.verified_at || new Date().toISOString()) : null,
          updated_at: new Date().toISOString() };
        facilities.set(id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (sql.startsWith("DELETE FROM facilities")) {
        const [id] = values;
        const existed = facilities.has(id);
        facilities.delete(id);
        return { rows: existed ? [{ id }] : [], rowCount: existed ? 1 : 0 };
      }
      if (sql.startsWith("SELECT id, name")) {
        return { rows: [...rows.values()].sort((a, b) => a.name.localeCompare(b.name)), rowCount: rows.size };
      }
      if (sql.startsWith("INSERT INTO locations")) {
        const [id, name, district, state, note, verification_status, source_url] = values;
        const row = { id, name, district, state, note, verification_status, source_url,
          verified_at: verification_status === "VERIFIED" ? new Date().toISOString() : null,
          created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        rows.set(id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (sql.startsWith("UPDATE locations")) {
        const [id, name, district, state, note, verification_status, source_url] = values;
        if (!rows.has(id)) return { rows: [], rowCount: 0 };
        const previous = rows.get(id);
        const row = { ...previous, name, district, state, note, verification_status, source_url,
          verified_at: verification_status === "VERIFIED" ? (previous.verified_at || new Date().toISOString()) : null,
          updated_at: new Date().toISOString() };
        rows.set(id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (sql.startsWith("DELETE FROM locations")) {
        const [id] = values;
        const existed = rows.has(id);
        rows.delete(id);
        return { rows: existed ? [{ id }] : [], rowCount: existed ? 1 : 0 };
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    }
  };
}

async function startServer() {
  process.env.ADMIN_EMAIL = "admin@example.test";
  process.env.ADMIN_PASSWORD = "test-password";
  process.env.ADMIN_TOKEN_SECRET = secret;
  const app = express();
  app.use(express.json());
  app.locals.pool = makePool();
  app.use("/api/admin", createAdminRouter());
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    app,
    baseUrl,
    async close() {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  };
}

async function login(baseUrl) {
  const response = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@example.test", password: "test-password" })
  });
  assert.equal(response.status, 200);
  return (await response.json()).token;
}

test("admin API requires authentication for location management", async (t) => {
  const server = await startServer();
  t.after(async () => server.close());
  const response = await fetch(`${server.baseUrl}/api/admin/locations`);
  assert.equal(response.status, 401);
});

test("admin login and location CRUD work through the protected HTTP routes", async (t) => {
  const server = await startServer();
  t.after(async () => server.close());
  const token = await login(server.baseUrl);
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
  const payload = {
    name: "Basara", district: "Nirmal", state: "Telangana",
    note: "Research location", verification_status: "PENDING_VERIFICATION", source_url: null
  };

  const createdResponse = await fetch(`${server.baseUrl}/api/admin/locations`, {
    method: "POST", headers, body: JSON.stringify(payload)
  });
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).data;
  assert.equal(created.name, "Basara");

  const listResponse = await fetch(`${server.baseUrl}/api/admin/locations`, { headers });
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).meta.count, 1);

  const updatedResponse = await fetch(`${server.baseUrl}/api/admin/locations/${created.id}`, {
    method: "PUT", headers,
    body: JSON.stringify({ ...payload, name: "Basara Temple Area" })
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).data.name, "Basara Temple Area");

  const deletedResponse = await fetch(`${server.baseUrl}/api/admin/locations/${created.id}`, {
    method: "DELETE", headers
  });
  assert.equal(deletedResponse.status, 200);
  assert.equal((await deletedResponse.json()).data.deleted, true);
});

test("admin API rejects VERIFIED locations without a source URL", async (t) => {
  const server = await startServer();
  t.after(async () => server.close());
  const token = await login(server.baseUrl);
  const response = await fetch(`${server.baseUrl}/api/admin/locations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name: "Test Ghat", district: "Nirmal", state: "Telangana", verification_status: "VERIFIED" })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /source URL is required/i);
});

test.after(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});


test("admin facility API supports authenticated create, list, update and delete", async (t) => {
  const server = await startServer();
  t.after(async () => server.close());
  const token = await login(server.baseUrl);
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const locationResponse = await fetch(`${server.baseUrl}/api/admin/locations`, { headers });
  assert.equal(locationResponse.status, 200);
  const payload = {
    location_id: "location-test",
    category: "ACCOMMODATION",
    name: "Pilgrim rest house",
    description: "Research candidate facility",
    address: "Near the town centre",
    contact_phone: null,
    verification_status: "PENDING_VERIFICATION",
    source_url: null
  };

  const createdResponse = await fetch(`${server.baseUrl}/api/admin/facilities`, {
    method: "POST", headers, body: JSON.stringify(payload)
  });
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).data;
  assert.equal(created.name, "Pilgrim rest house");
  assert.equal(created.category, "ACCOMMODATION");

  const listResponse = await fetch(`${server.baseUrl}/api/admin/facilities`, { headers });
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).meta.count, 1);

  const updatedResponse = await fetch(`${server.baseUrl}/api/admin/facilities/${created.id}`, {
    method: "PUT", headers, body: JSON.stringify({ ...payload, name: "Updated rest house" })
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).data.name, "Updated rest house");

  const deletedResponse = await fetch(`${server.baseUrl}/api/admin/facilities/${created.id}`, {
    method: "DELETE", headers
  });
  assert.equal(deletedResponse.status, 200);
  assert.equal((await deletedResponse.json()).data.deleted, true);
});

test("admin facility API rejects VERIFIED facilities without a source URL", async (t) => {
  const server = await startServer();
  t.after(async () => server.close());
  const token = await login(server.baseUrl);
  const response = await fetch(`${server.baseUrl}/api/admin/facilities`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      location_id: "location-test",
      category: "MEDICAL",
      name: "First aid point",
      verification_status: "VERIFIED"
    })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /source URL is required/i);
});
