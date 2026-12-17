import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_SECONDS = 8 * 60 * 60;

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function issueAdminToken(email, secret, now = Date.now()) {
  if (!secret || secret.length < 32) throw new Error("ADMIN_TOKEN_SECRET must contain at least 32 characters.");
  const payload = Buffer.from(JSON.stringify({
    sub: email,
    role: "admin",
    exp: Math.floor(now / 1000) + TOKEN_TTL_SECONDS
  })).toString("base64url");
  const input = `v1.${payload}`;
  return `${input}.${sign(input, secret)}`;
}

export function verifyAdminToken(token, secret, now = Date.now()) {
  if (!secret || secret.length < 32 || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const input = `${parts[0]}.${parts[1]}`;
  if (!safeEqual(sign(input, secret), parts[2])) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (payload.role !== "admin" || typeof payload.sub !== "string" || payload.exp <= Math.floor(now / 1000)) return null;
    return { email: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function adminAuthRequired(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const user = verifyAdminToken(token, process.env.ADMIN_TOKEN_SECRET);
  if (!user) return res.status(401).json({ error: "A valid admin session is required." });
  req.admin = user;
  return next();
}

export { safeEqual, TOKEN_TTL_SECONDS };
