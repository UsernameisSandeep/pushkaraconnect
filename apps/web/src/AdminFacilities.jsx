import React, { useCallback, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const EMPTY = { location_id: "", category: "ACCOMMODATION", name: "", description: "", address: "", contact_phone: "", verification_status: "RESEARCH_CANDIDATE", source_url: "" };
const CATEGORIES = ["ACCOMMODATION", "FOOD", "MEDICAL", "TOILET", "PARKING", "TRANSPORT", "HELP_DESK", "OTHER"];

export default function AdminFacilities({ token, locations, onSessionExpired }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) }
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) { onSessionExpired(); throw new Error("Admin session expired. Sign in again."); }
    if (!response.ok) throw new Error(result.error || "Facility request failed.");
    return result;
  }, [token, onSessionExpired]);

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try { const result = await request("/api/admin/facilities"); setItems(result.data || []); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [request]);

  useEffect(() => { refresh(); }, [refresh]);

  function edit(item) {
    setEditingId(item.id);
    setForm({ location_id: item.location_id, category: item.category, name: item.name, description: item.description || "", address: item.address || "", contact_phone: item.contact_phone || "", verification_status: item.verification_status, source_url: item.source_url || "" });
  }
  function reset() { setEditingId(""); setForm({ ...EMPTY, location_id: locations[0]?.id || "" }); }

  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...form, source_url: form.source_url.trim() || null, contact_phone: form.contact_phone.trim() || null };
      await request(editingId ? `/api/admin/facilities/${encodeURIComponent(editingId)}` : "/api/admin/facilities", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify(payload)
      });
      setNotice(editingId ? "Facility updated." : "Facility added.");
      reset(); await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await request(`/api/admin/facilities/${encodeURIComponent(item.id)}`, { method: "DELETE" }); setNotice("Facility deleted."); if (editingId === item.id) reset(); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <section className="admin-facilities">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">SERVICE DIRECTORY</p><h1>Facilities management</h1><p className="admin-muted">Manage accommodation, food, medical support, transport and other services by location.</p></div><div className="admin-stat"><strong>{items.length}</strong><span>Facilities</span></div></div>
    {error && <p className="admin-alert" role="alert">{error}</p>}
    {notice && <p className="admin-notice" role="status">{notice}</p>}
    <div className="admin-layout">
      <form className="admin-form-card" onSubmit={save}>
        <div className="admin-card-heading"><h2>{editingId ? "Edit facility" : "Add a facility"}</h2>{editingId && <button type="button" className="admin-text-button" onClick={reset}>Cancel</button>}</div>
        <label>Related location<select required value={form.location_id} onChange={e => setForm({ ...form, location_id: e.target.value })}><option value="">Choose location</option>{locations.map(x => <option key={x.id} value={x.id}>{x.name} · {x.district}</option>)}</select></label>
        <label>Category<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map(x => <option key={x} value={x}>{x.replaceAll("_", " ")}</option>)}</select></label>
        <label>Facility name<input required maxLength={160} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name of service or facility" /></label>
        <label>Description<textarea rows={2} maxLength={1000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <label>Address<input maxLength={500} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></label>
        <label>Contact phone<input maxLength={40} value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} /></label>
        <label>Verification status<select value={form.verification_status} onChange={e => setForm({ ...form, verification_status: e.target.value })}><option value="RESEARCH_CANDIDATE">Research candidate</option><option value="PENDING_VERIFICATION">Pending verification</option><option value="VERIFIED">Verified</option><option value="REJECTED">Rejected</option></select></label>
        <label>Source URL{form.verification_status === "VERIFIED" && <span className="admin-required"> required for verified status</span>}<input type="url" value={form.source_url} onChange={e => setForm({ ...form, source_url: e.target.value })} placeholder="https://…" /></label>
        <p className="admin-form-hint">Only mark a facility verified after human review of a reliable source.</p>
        <button className="admin-primary" type="submit" disabled={busy || locations.length === 0}>{busy ? "Saving…" : editingId ? "Save facility" : "Add facility"}</button>
        {locations.length === 0 && <p className="admin-form-hint">Add a location before creating a facility.</p>}
      </form>
      <section className="admin-list-card">
        <div className="admin-card-heading"><h2>Saved facilities</h2><button type="button" className="admin-text-button" onClick={refresh} disabled={busy}>Refresh</button></div>
        {!busy && items.length === 0 && <p className="admin-empty">No facilities added yet.</p>}
        <div className="admin-location-list">{items.map(item => <article className="admin-location-item" key={item.id}>
          <div className="admin-location-main"><strong>{item.name}</strong><span>{item.location_name || item.location_id} · {item.category.replaceAll("_", " ")}</span><small>{item.verification_status.replaceAll("_", " ")}</small>{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer">Open source ↗</a>}</div>
          <div className="admin-item-actions"><button type="button" onClick={() => edit(item)}>Edit</button><button type="button" className="admin-delete" onClick={() => remove(item)}>Delete</button></div>
        </article>)}</div>
      </section>
    </div>
  </section>;
}
