import "dotenv/config";
import express from "express";
import cors from "cors";
import pg from "pg";
import { parseLocationFilters } from "./validation.js";
import { createAdminRouter } from "./admin.js";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT) || 4000;
const allowedOrigins = (process.env.WEB_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "HEAD", "POST", "PUT", "DELETE", "OPTIONS"],
}));
app.use(express.json({ limit: "32kb" }));

const sampleLocations = [
  { id: "ap-rajahmundry", name: "Rajamahendravaram", district: "East Godavari", state: "Andhra Pradesh", note: "Godavari riverfront area", status: "RESEARCH_CANDIDATE" },
  { id: "ap-kovvur", name: "Kovvur", district: "East Godavari", state: "Andhra Pradesh", note: "Godavari riverfront area", status: "RESEARCH_CANDIDATE" },
  { id: "ap-pattiseema", name: "Pattiseema", district: "Polavaram", state: "Andhra Pradesh", note: "Godavari river area", status: "RESEARCH_CANDIDATE" },
  { id: "ts-basara", name: "Basara", district: "Nirmal", state: "Telangana", note: "Godavari river area", status: "RESEARCH_CANDIDATE" },
  { id: "ts-dharmapuri", name: "Dharmapuri", district: "Jagtial", state: "Telangana", note: "Godavari river area", status: "RESEARCH_CANDIDATE" },
  { id: "ts-bhadrachalam", name: "Bhadrachalam", district: "Bhadradri Kothagudem", state: "Telangana", note: "Godavari river area", status: "RESEARCH_CANDIDATE" }
];

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
      max: 10,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000
    })
  : null;

app.locals.pool = pool;

app.get("/api/health", async (_req, res) => {
  let database = "not_configured";
  if (pool) {
    try {
      await pool.query("SELECT 1");
      database = "connected";
    } catch (error) {
      database = "unavailable";
      console.error("Database health check failed:", error.message);
    }
  }
  res.status(database === "unavailable" ? 503 : 200).json({
    status: database === "unavailable" ? "degraded" : "ok",
    service: "PushkaraConnect API",
    database,
    timestamp: new Date().toISOString()
  });
});

app.get("/api/locations", async (req, res, next) => {
  const filters = parseLocationFilters(req.query);
  if (filters.error) {
    return res.status(400).json({ error: filters.error });
  }
  const { search, state } = filters;

  try {
    let locations;
    let source = "sample_data";

    if (pool) {
      const result = await pool.query(
        `SELECT id, name, district, state, note, verification_status, source_url, verified_at
         FROM locations
         WHERE ($1 = '' OR name ILIKE '%' || $1 || '%' OR district ILIKE '%' || $1 || '%' OR state ILIKE '%' || $1 || '%')
           AND ($2 = '' OR state = $2)
         ORDER BY state, district, name`,
        [search, state]
      );
      locations = result.rows.map((row) => ({
        ...row,
        status: row.verification_status
      }));
      source = "postgresql";
    } else {
      locations = sampleLocations.filter((place) => {
        const searchable = `${place.name} ${place.district} ${place.state}`.toLowerCase();
        return searchable.includes(search.toLowerCase()) && (!state || place.state === state);
      });
    }

    return res.json({ data: locations, meta: { source, count: locations.length } });
  } catch (error) {
    return next(error);
  }
});

app.use("/api/admin", createAdminRouter());

app.use((error, _req, res, _next) => {
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large." });
  }
  if (error?.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ error: "This website origin is not allowed." });
  }
  console.error("API request failed:", error.message);
  return res.status(500).json({ error: "The server could not complete the request." });
});

const server = app.listen(port, () => {
  console.log(`PushkaraConnect API listening on http://localhost:${port}`);
  console.log(pool ? "Database mode: PostgreSQL configured" : "Database mode: sample data (DATABASE_URL not set)");
});

async function shutdown(signal) {
  console.log(`${signal} received; shutting down PushkaraConnect API.`);
  server.close(async () => {
    if (pool) await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

export { app };
