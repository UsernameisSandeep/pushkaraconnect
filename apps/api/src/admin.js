import { Router } from "express";
import { randomUUID } from "node:crypto";
import { adminAuthRequired, issueAdminToken, safeEqual } from "./auth.js";

const STATES = new Set(["Andhra Pradesh", "Telangana"]);
const STATUSES = new Set(["RESEARCH_CANDIDATE", "PENDING_VERIFICATION", "VERIFIED", "REJECTED"]);
const MAX_TEXT = 160;

function validateLocation(input = {}) {
  const fields = ["name", "district", "state", "note", "verification_status", "source_url"];
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "A location object is required." };
  for (const key of Object.keys(input)) {
    if (!fields.includes(key)) return { error: `Unsupported field: ${key}.` };
  }
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const district = typeof input.district === "string" ? input.district.trim() : "";
  const state = typeof input.state === "string" ? input.state.trim() : "";
  const note = input.note === undefined ? "" : input.note;
  const status = input.verification_status || "RESEARCH_CANDIDATE";
  const sourceUrl = input.source_url || null;
  if (!name || name.length > MAX_TEXT) return { error: "Name is required and must be 160 characters or fewer." };
  if (!district || district.length > MAX_TEXT) return { error: "District is required and must be 160 characters or fewer." };
  if (!STATES.has(state)) return { error: "State must be Andhra Pradesh or Telangana." };
  if (typeof note !== "string" || note.length > 1000) return { error: "Note must be text up to 1000 characters." };
  if (!STATUSES.has(status)) return { error: "Invalid verification status." };
  if (status === "VERIFIED" && !sourceUrl) return { error: "A source URL is required before a location can be marked VERIFIED." };
  if (sourceUrl !== null) {
    try {
      const parsed = new URL(sourceUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
    } catch {
      return { error: "Source URL must be a valid HTTP or HTTPS URL." };
    }
  }
  return { value: { name, district, state, note, verification_status: status, source_url: sourceUrl } };
}

function databaseRequired(req, res, next) {
  if (!req.app.locals.pool) return res.status(503).json({ error: "Admin changes require the configured PostgreSQL database." });
  return next();
}

export function createAdminRouter() {
  const router = Router();
  const attempts = new Map();

  router.post("/login", (req, res) => {
    const now = Date.now();
    const key = req.ip || "unknown";
    const record = attempts.get(key) || { count: 0, resetAt: now + 15 * 60 * 1000 };
    if (now > record.resetAt) { record.count = 0; record.resetAt = now + 15 * 60 * 1000; }
    if (record.count >= 5) return res.status(429).json({ error: "Too many login attempts. Try again in 15 minutes." });

    const expectedEmail = process.env.ADMIN_EMAIL || "";
    const expectedPassword = process.env.ADMIN_PASSWORD || "";
    const tokenSecret = process.env.ADMIN_TOKEN_SECRET || "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const configured = expectedEmail && expectedPassword && tokenSecret.length >= 32;
    if (!configured || !safeEqual(email.toLowerCase(), expectedEmail.toLowerCase()) || !safeEqual(password, expectedPassword)) {
      record.count += 1;
      attempts.set(key, record);
      return res.status(configured ? 401 : 503).json({ error: configured ? "Email or password is incorrect." : "Admin login is not configured on the server." });
    }
    attempts.delete(key);
    return res.json({ token: issueAdminToken(expectedEmail, tokenSecret), expiresIn: 8 * 60 * 60, user: { email: expectedEmail, role: "admin" } });
  });

  router.use(adminAuthRequired, databaseRequired);

  router.get("/locations", async (req, res, next) => {
    try {
      const result = await req.app.locals.pool.query(
        "SELECT id, name, district, state, note, verification_status, source_url, verified_at, created_at, updated_at FROM locations ORDER BY updated_at DESC, name"
      );
      return res.json({ data: result.rows, meta: { count: result.rowCount } });
    } catch (error) { return next(error); }
  });

  router.post("/locations", async (req, res, next) => {
    const parsed = validateLocation(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const id = `loc_${randomUUID()}`;
    try {
      const { value } = parsed;
      const result = await req.app.locals.pool.query(
        "INSERT INTO locations (id, name, district, state, note, verification_status, source_url, verified_at) VALUES ($1,$2,$3,$4,$5,$6,$7,CASE WHEN $6='VERIFIED' THEN NOW() ELSE NULL END) RETURNING id, name, district, state, note, verification_status, source_url, verified_at, created_at, updated_at",
        [id, value.name, value.district, value.state, value.note, value.verification_status, value.source_url]
      );
      return res.status(201).json({ data: result.rows[0] });
    } catch (error) { return next(error); }
  });

  router.put("/locations/:id", async (req, res, next) => {
    const parsed = validateLocation(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    try {
      const { value } = parsed;
      const result = await req.app.locals.pool.query(
        "UPDATE locations SET name=$2, district=$3, state=$4, note=$5, verification_status=$6, source_url=$7, updated_at=NOW(), verified_at=CASE WHEN $6='VERIFIED' THEN COALESCE(verified_at, NOW()) ELSE NULL END WHERE id=$1 RETURNING id, name, district, state, note, verification_status, source_url, verified_at, created_at, updated_at",
        [req.params.id, value.name, value.district, value.state, value.note, value.verification_status, value.source_url]
      );
      if (!result.rowCount) return res.status(404).json({ error: "Location not found." });
      return res.json({ data: result.rows[0] });
    } catch (error) { return next(error); }
  });

  router.delete("/locations/:id", async (req, res, next) => {
    try {
      const result = await req.app.locals.pool.query("DELETE FROM locations WHERE id=$1 RETURNING id", [req.params.id]);
      if (!result.rowCount) return res.status(404).json({ error: "Location not found." });
      return res.json({ data: { id: result.rows[0].id, deleted: true } });
    } catch (error) { return next(error); }
  });


  const FACILITY_CATEGORIES = new Set(["ACCOMMODATION", "FOOD", "MEDICAL", "TOILET", "PARKING", "TRANSPORT", "HELP_DESK", "OTHER"]);
  function validateFacility(input = {}) {
    const allowed = ["location_id", "category", "name", "description", "address", "contact_phone", "verification_status", "source_url"];
    if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "A facility object is required." };
    for (const key of Object.keys(input)) if (!allowed.includes(key)) return { error: `Unsupported field: ${key}.` };
    const value = {
      location_id: typeof input.location_id === "string" ? input.location_id.trim() : "",
      category: typeof input.category === "string" ? input.category.trim().toUpperCase() : "",
      name: typeof input.name === "string" ? input.name.trim() : "",
      description: input.description === undefined ? "" : input.description,
      address: input.address === undefined ? "" : input.address,
      contact_phone: input.contact_phone === undefined || input.contact_phone === "" ? null : input.contact_phone,
      verification_status: input.verification_status || "RESEARCH_CANDIDATE",
      source_url: input.source_url || null
    };
    if (!value.location_id || value.location_id.length > 160) return { error: "A valid location is required." };
    if (!FACILITY_CATEGORIES.has(value.category)) return { error: "Invalid facility category." };
    if (!value.name || value.name.length > MAX_TEXT) return { error: "Name is required and must be 160 characters or fewer." };
    if (typeof value.description !== "string" || value.description.length > 1000) return { error: "Description must be text up to 1000 characters." };
    if (typeof value.address !== "string" || value.address.length > 500) return { error: "Address must be text up to 500 characters." };
    if (value.contact_phone !== null && (typeof value.contact_phone !== "string" || value.contact_phone.length > 40)) return { error: "Contact phone must be text up to 40 characters." };
    if (!STATUSES.has(value.verification_status)) return { error: "Invalid verification status." };
    if (value.verification_status === "VERIFIED" && !value.source_url) return { error: "A source URL is required before a facility can be marked VERIFIED." };
    if (value.source_url !== null) {
      try { const parsed = new URL(value.source_url); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol"); }
      catch { return { error: "Source URL must be a valid HTTP or HTTPS URL." }; }
    }
    return { value };
  }

  router.get("/facilities", async (req, res, next) => {
    try {
      const result = await req.app.locals.pool.query(
        `SELECT f.*, l.name AS location_name FROM facilities f INNER JOIN locations l ON l.id=f.location_id ORDER BY f.updated_at DESC, f.name`
      );
      return res.json({ data: result.rows, meta: { count: result.rowCount } });
    } catch (error) { return next(error); }
  });

  router.post("/facilities", async (req, res, next) => {
    const parsed = validateFacility(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const id = `fac_${randomUUID()}`;
    const v = parsed.value;
    try {
      const result = await req.app.locals.pool.query(
        `INSERT INTO facilities (id, location_id, category, name, description, address, contact_phone, verification_status, source_url, verified_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CASE WHEN $8='VERIFIED' THEN NOW() ELSE NULL END)
         RETURNING *`,
        [id, v.location_id, v.category, v.name, v.description, v.address, v.contact_phone, v.verification_status, v.source_url]
      );
      return res.status(201).json({ data: result.rows[0] });
    } catch (error) { return next(error); }
  });

  router.put("/facilities/:id", async (req, res, next) => {
    const parsed = validateFacility(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const v = parsed.value;
    try {
      const result = await req.app.locals.pool.query(
        `UPDATE facilities SET location_id=$2, category=$3, name=$4, description=$5, address=$6, contact_phone=$7,
         verification_status=$8, source_url=$9, updated_at=NOW(),
         verified_at=CASE WHEN $8='VERIFIED' THEN COALESCE(verified_at,NOW()) ELSE NULL END
         WHERE id=$1 RETURNING *`,
        [req.params.id, v.location_id, v.category, v.name, v.description, v.address, v.contact_phone, v.verification_status, v.source_url]
      );
      if (!result.rowCount) return res.status(404).json({ error: "Facility not found." });
      return res.json({ data: result.rows[0] });
    } catch (error) { return next(error); }
  });

  router.delete("/facilities/:id", async (req, res, next) => {
    try {
      const result = await req.app.locals.pool.query("DELETE FROM facilities WHERE id=$1 RETURNING id", [req.params.id]);
      if (!result.rowCount) return res.status(404).json({ error: "Facility not found." });
      return res.json({ data: { id: result.rows[0].id, deleted: true } });
    } catch (error) { return next(error); }
  });

  return router;
}
