import React, { useCallback, useEffect, useState } from "react";
import "./admin.css";
import AdminFacilities from "./AdminFacilities.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const EMPTY_FORM = { name: "", district: "", state: "Andhra Pradesh", note: "", verification_status: "RESEARCH_CANDIDATE", source_url: "" };

export default function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem("pushkara_admin_token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) {
      sessionStorage.removeItem("pushkara_admin_token");
      setToken("");
      throw new Error("Your admin session expired. Please sign in again.");
    }
    if (!response.ok) throw new Error(result.error || "The request could not be completed.");
    return result;
  }, [token]);

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await request("/api/admin/locations");
      setLocations(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    if (token) loadLocations();
  }, [token, loadLocations]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      sessionStorage.setItem("pushkara_admin_token", result.token);
      setToken(result.token);
      setPassword("");
      setNotice("Signed in successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(place) {
    setEditingId(place.id);
    setForm({
      name: place.name || "",
      district: place.district || "",
      state: place.state || "Andhra Pradesh",
      note: place.note || "",
      verification_status: place.verification_status || "RESEARCH_CANDIDATE",
      source_url: place.source_url || ""
    });
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId("");
    setForm(EMPTY_FORM);
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = { ...form, source_url: form.source_url.trim() || null };
      const path = editingId ? `/api/admin/locations/${encodeURIComponent(editingId)}` : "/api/admin/locations";
      await request(path, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      setNotice(editingId ? "Location updated." : "Location added.");
      resetForm();
      await loadLocations();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(place) {
    if (!window.confirm(`Delete ${place.name}? This cannot be undone.`)) return;
    setError("");
    setNotice("");
    try {
      await request(`/api/admin/locations/${encodeURIComponent(place.id)}`, { method: "DELETE" });
      setNotice(`${place.name} deleted.`);
      if (editingId === place.id) resetForm();
      await loadLocations();
    } catch (err) {
      setError(err.message);
    }
  }

  const logout = useCallback(() => {
    sessionStorage.removeItem("pushkara_admin_token");
    setToken("");
    setLocations([]);
    resetForm();
    setNotice("");
    setError("");
  }, []);

  if (!token) {
    return <main className="admin-shell admin-login-shell">
      <a className="admin-brand" href="/">Pushkara<span>Connect</span></a>
      <form className="admin-login-card" onSubmit={handleLogin}>
        <p className="admin-eyebrow">SECURE WORKSPACE</p>
        <h1>Admin sign in</h1>
        <p className="admin-muted">Manage location records and their verification sources.</p>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="admin-primary" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button>
        <a className="admin-back-link" href="/">← Back to public website</a>
      </form>
    </main>;
  }

  return <main className="admin-shell">
    <header className="admin-topbar">
      <a className="admin-brand" href="/">Pushkara<span>Connect</span><small>ADMIN</small></a>
      <div className="admin-top-actions"><a href="/" target="_blank" rel="noreferrer">View public site ↗</a><button type="button" className="admin-logout" onClick={logout}>Sign out</button></div>
    </header>
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">CONTENT MANAGEMENT</p><h1>Location directory</h1><p className="admin-muted">Review and maintain research locations, sources and verification status.</p></div><div className="admin-stat"><strong>{locations.length}</strong><span>Locations</span></div></div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      <div className="admin-layout">
        <form className="admin-form-card" onSubmit={handleSave}>
          <div className="admin-card-heading"><h2>{editingId ? "Edit location" : "Add a location"}</h2>{editingId && <button type="button" className="admin-text-button" onClick={resetForm}>Cancel edit</button>}</div>
          <label>Location name<input required maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Basara" /></label>
          <div className="admin-form-row">
            <label>District<input required maxLength={160} value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} placeholder="District" /></label>
            <label>State<select value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}><option>Andhra Pradesh</option><option>Telangana</option></select></label>
          </div>
          <label>Notes<textarea rows={3} maxLength={1000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Context for the research team" /></label>
          <label>Verification status<select value={form.verification_status} onChange={(event) => setForm({ ...form, verification_status: event.target.value })}><option value="RESEARCH_CANDIDATE">Research candidate</option><option value="PENDING_VERIFICATION">Pending verification</option><option value="VERIFIED">Verified</option><option value="REJECTED">Rejected</option></select></label>
          <label>Source URL{form.verification_status === "VERIFIED" && <span className="admin-required"> required for verified status</span>}<input type="url" value={form.source_url} onChange={(event) => setForm({ ...form, source_url: event.target.value })} placeholder="https://…" /></label>
          <p className="admin-form-hint">Only mark a record verified after a human review of a reliable source. A source link alone does not establish official bathing access.</p>
          <button className="admin-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add location"}</button>
        </form>
        <section className="admin-list-card">
          <div className="admin-card-heading"><h2>Saved locations</h2><button type="button" className="admin-text-button" onClick={loadLocations} disabled={loading}>{loading ? "Loading…" : "Refresh"}</button></div>
          {loading && <p className="admin-muted">Loading location records…</p>}
          {!loading && locations.length === 0 && <p className="admin-empty">No location records found.</p>}
          <div className="admin-location-list">{locations.map((place) => <article className="admin-location-item" key={place.id}>
            <div className="admin-location-main"><strong>{place.name}</strong><span>{place.district} · {place.state}</span><small>{(place.verification_status || "RESEARCH_CANDIDATE").replaceAll("_", " ")}</small>{place.source_url && <a href={place.source_url} target="_blank" rel="noreferrer">Open source ↗</a>}</div>
            <div className="admin-item-actions"><button type="button" onClick={() => startEdit(place)}>Edit</button><button type="button" className="admin-delete" onClick={() => handleDelete(place)}>Delete</button></div>
          </article>)}</div>
        </section>
      </div>
      <AdminFacilities token={token} locations={locations} onSessionExpired={logout} />
      <p className="admin-footer-note">PushkaraConnect is an independent project. Confirm public information with relevant authorities before publishing it as official.</p>
    </section>
  </main>;
}
