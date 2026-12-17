import React, { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const features = [
  { number: "01", title: "Explore locations", description: "Discover places being researched for the pilgrim information directory.", icon: "⌖" },
  { number: "02", title: "Plan your visit", description: "Organise places you want to visit and prepare for your journey.", icon: "▤" },
  { number: "03", title: "Find facilities", description: "Look up accommodation, transport and essential services as they are verified.", icon: "⌂" },
  { number: "04", title: "Stay informed", description: "Read sourced announcements with clear verification information.", icon: "◉" },
];

function App() {
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dataSource, setDataSource] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [facilityCategory, setFacilityCategory] = useState("ALL");
  const [facilityLocation, setFacilityLocation] = useState("ALL");
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadLocations() {
      try {
        setLoading(true);
        setLoadError("");
        const response = await fetch(`${API_URL}/api/locations`, { signal: controller.signal });
        if (!response.ok) throw new Error("The locations service returned an error.");
        const result = await response.json();
        setLocations(result.data || []);
        setDataSource(result.meta?.source || "");
      } catch (error) {
        if (error.name !== "AbortError") setLoadError("We couldn't load the location directory. Please check that the API server is running.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadLocations();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadFacilities() {
      try {
        setFacilitiesLoading(true);
        setFacilitiesError("");
        const params = new URLSearchParams();
        if (facilityCategory !== "ALL") params.set("category", facilityCategory);
        if (facilityLocation !== "ALL") params.set("location_id", facilityLocation);
        const suffix = params.toString() ? `?${params.toString()}` : "";
        const response = await fetch(`${API_URL}/api/facilities${suffix}`, { signal: controller.signal });
        if (!response.ok) throw new Error("The facilities service returned an error.");
        const result = await response.json();
        setFacilities(result.data || []);
      } catch (error) {
        if (error.name !== "AbortError") setFacilitiesError("We couldn’t load verified facilities. Please try again later.");
      } finally {
        if (!controller.signal.aborted) setFacilitiesLoading(false);
      }
    }
    loadFacilities();
    return () => controller.abort();
  }, [facilityCategory, facilityLocation]);

  const filteredLocations = useMemo(() => locations.filter((place) => {
    const searchable = `${place.name} ${place.district} ${place.state}`.toLowerCase();
    return searchable.includes(search.toLowerCase()) && (stateFilter === "All" || place.state === stateFilter);
  }), [locations, search, stateFilter]);

  const displayStatus = (status) => status === "RESEARCH_CANDIDATE" ? "Research candidate" : status.replaceAll("_", " ").toLowerCase();

  return <main>
    <nav className="nav container" aria-label="Main navigation">
      <a className="brand" href="#" aria-label="PushkaraConnect home"><span className="brand-mark">P</span><span>Pushkara<span className="brand-light">Connect</span></span></a>
      <div className="nav-links"><a href="#ghats">Explore</a><a href="#facilities">Facilities</a><a href="#about">About</a><a className="nav-cta" href="mailto:hello@pushkaraconnect.in">Get updates <span>↗</span></a></div>
    </nav>

    <section className="hero container">
      <div className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> BUILT FOR THE GODAVARI</div>
        <h1>Every pilgrim.<br /><em>Every journey.</em><br />Connected.</h1>
        <p className="hero-description">A simpler way to prepare for Godavari Pushkaralu 2027. Discover places, find useful services and plan your visit with confidence.</p>
        <div className="hero-actions"><a className="primary-button" href="#ghats">Explore locations <span>→</span></a><a className="text-link" href="#about">Why PushkaraConnect?</a></div>
        <p className="hero-note">A community-focused information platform · Andhra Pradesh & Telangana</p>
      </div>
      <div className="hero-art" aria-label="Illustration of a river at sunrise"><div className="sun" /><div className="river-label">THE GODAVARI</div><div className="river river-one" /><div className="river river-two" /><div className="river river-three" /><div className="temple">⌂</div><div className="art-caption"><span>01 / 2027</span><span>A journey of faith</span></div></div>
    </section>

    <section className="features-section" id="features"><div className="container">
      <div className="section-heading"><div><div className="eyebrow">THE PLATFORM</div><h2>Everything you need,<br /><em>in one place.</em></h2></div><p>Useful information for a more organised pilgrimage — designed around the needs of pilgrims and local communities.</p></div>
      <div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.number}><div className="feature-top"><span>{feature.number}</span><span className="feature-icon">{feature.icon}</span></div><h3>{feature.title}</h3><p>{feature.description}</p><span className="card-arrow">↗</span></article>)}</div>
    </div></section>

    <section className="directory-section" id="ghats"><div className="container">
      <div className="eyebrow">START EXPLORING</div>
      <div className="directory-heading"><div><h2>Godavari location<br /><em>research directory.</em></h2><p>Explore places currently being researched for the platform.</p></div><span className="directory-count">{filteredLocations.length} places</span></div>
      <div className="directory-notice"><strong>Important:</strong> These are research candidates, not a list of officially designated bathing ghats. Access, bathing permission, facilities and safety information must be confirmed with the relevant authorities before publication.</div>
      <div className="directory-controls">
        <label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search place, district or state..." aria-label="Search locations" /></label>
        <div className="filter-buttons" aria-label="Filter by state">
          {["All", "Andhra Pradesh", "Telangana"].map((state) => <button key={state} className={stateFilter === state ? "filter-button active" : "filter-button"} onClick={() => setStateFilter(state)}>{state}</button>)}
        </div>
      </div>
      {loading && <p className="empty-state">Loading locations from the PushkaraConnect API…</p>}
      {loadError && <p className="empty-state" role="alert">{loadError}</p>}
      {!loading && !loadError && <div className="directory-source">Directory source: {dataSource === "postgresql" ? "PostgreSQL database" : "API sample records — database not connected yet"}</div>}
      {!loading && !loadError && <div className="location-grid">{filteredLocations.map((place) => <article className="location-card" key={place.id}>
        <div className="location-card-top"><span className="location-pin">⌖</span><span className="status-pill">{displayStatus(place.status)}</span></div>
        <h3>{place.name}</h3><p className="location-district">{place.district} · {place.state}</p><p className="location-note">{place.note}</p>
        <button type="button" className="location-card-footer" onClick={() => setSelectedLocation(place)}>View details <span>↗</span></button>
      </article>)}</div>}
      {selectedLocation && <div className="detail-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setSelectedLocation(null); }}>
        <section className="location-detail" role="dialog" aria-modal="true" aria-labelledby="location-detail-title">
          <div className="detail-topline"><span className="eyebrow">LOCATION INFORMATION</span><button type="button" className="detail-close" onClick={() => setSelectedLocation(null)} aria-label="Close location details">×</button></div>
          <h3 id="location-detail-title">{selectedLocation.name}</h3>
          <p className="detail-location">{selectedLocation.district} · {selectedLocation.state}</p>
          <div className="detail-status"><span>Research status</span><strong>{displayStatus(selectedLocation.verification_status || selectedLocation.status || "RESEARCH_CANDIDATE")}</strong></div>
          <div className="detail-field"><span>About this location</span><p>{selectedLocation.note || "No additional description has been added yet."}</p></div>
          <div className="detail-field"><span>Verification</span><p>{selectedLocation.verified_at ? `Last verified: ${new Date(selectedLocation.verified_at).toLocaleDateString("en-IN")}` : "Not yet verified by the project team."}</p></div>
          <div className="detail-field"><span>Information source</span><p>{selectedLocation.source_url ? <a href={selectedLocation.source_url} target="_blank" rel="noreferrer">Open source reference ↗</a> : "No source reference has been added yet."}</p></div>
          <p className="detail-disclaimer">This is a research candidate, not confirmation of an officially designated bathing ghat. Please follow current instructions from the relevant authorities.</p>
          <button type="button" className="detail-done" onClick={() => setSelectedLocation(null)}>Close details</button>
        </section>
      </div>}
      {!loading && !loadError && filteredLocations.length === 0 && <p className="empty-state">No matching places. Try another search or state filter.</p>}
    </div></section>

    <section className="facilities-section" id="facilities"><div className="container">
      <div className="eyebrow">VERIFIED ESSENTIAL SERVICES</div>
      <div className="directory-heading"><div><h2>Find helpful<br /><em>facilities nearby.</em></h2><p>Browse services linked to locations in the research directory.</p></div><span className="directory-count">{facilities.length} verified services</span></div>
      <div className="directory-notice"><strong>Verification matters:</strong> Only facilities reviewed and marked VERIFIED by the project team appear here. Please confirm availability and operating details with the provider before travelling.</div>
      <div className="facility-controls">
        <label className="facility-select-label">Service category
          <select value={facilityCategory} onChange={(event) => setFacilityCategory(event.target.value)}>
            <option value="ALL">All categories</option>
            <option value="ACCOMMODATION">Accommodation</option><option value="FOOD">Food</option><option value="MEDICAL">Medical</option><option value="TOILET">Toilets</option><option value="PARKING">Parking</option><option value="TRANSPORT">Transport</option><option value="HELP_DESK">Help desk</option><option value="OTHER">Other services</option>
          </select>
        </label>
        <label className="facility-select-label">Location
          <select value={facilityLocation} onChange={(event) => setFacilityLocation(event.target.value)}>
            <option value="ALL">All locations</option>
            {locations.map((place) => <option value={place.id} key={place.id}>{place.name} · {place.state}</option>)}
          </select>
        </label>
      </div>
      {facilitiesLoading && <p className="empty-state">Loading verified facilities…</p>}
      {facilitiesError && <p className="empty-state" role="alert">{facilitiesError}</p>}
      {!facilitiesLoading && !facilitiesError && facilities.length > 0 && <div className="facility-grid">{facilities.map((facility) => <article className="facility-card" key={facility.id}>
        <div className="facility-card-top"><span className="facility-category">{facility.category.replaceAll("_", " ")}</span><span className="facility-verified">✓ Verified</span></div>
        <h3>{facility.name}</h3><p className="facility-location">{facility.location_name} · {facility.district}, {facility.state}</p>
        {facility.description && <p className="facility-description">{facility.description}</p>}
        {facility.address && <p className="facility-detail"><strong>Address</strong>{facility.address}</p>}
        {facility.contact_phone && <p className="facility-detail"><strong>Contact</strong><a href={`tel:${facility.contact_phone}`}>{facility.contact_phone}</a></p>}
        {facility.source_url && <a className="facility-source" href={facility.source_url} target="_blank" rel="noreferrer">View source reference ↗</a>}
      </article>)}</div>}
      {!facilitiesLoading && !facilitiesError && facilities.length === 0 && <p className="empty-state">No verified facilities match these filters yet. Please check again as verified information is added.</p>}
    </div></section>

    <section className="about-section container" id="about"><div className="about-mark">P.</div><div><div className="eyebrow">OUR PURPOSE</div><h2>Technology that helps<br /><em>people come together.</em></h2><p>PushkaraConnect is an independent project in development. Public information will be published only after its source and verification status are checked. It is not an official government service.</p></div></section>
    <footer className="footer container"><a className="brand" href="#"><span className="brand-mark">P</span><span>Pushkara<span className="brand-light">Connect</span></span></a><span>Made with care for the Godavari community · 2026</span></footer>
  </main>;
}

export default App;
