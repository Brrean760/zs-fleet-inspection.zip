import { useState, useRef } from "react";

// ── Config ────────────────────────────────────────────────────────────────────
// Calls /api/submit (Vercel serverless proxy → Make.com).
// Avoids browser CORS issues. The actual webhook URL lives in api/submit.js.
const SUBMIT_URL = "/api/submit";

// ── Checklist definition ──────────────────────────────────────────────────────
const CHECKLIST = [
  { id: "wash",       cat: "Exterior", label: "Exterior wash completed" },
  { id: "wheels",     cat: "Exterior", label: "Wheels and tires cleaned" },
  { id: "tires",      cat: "Exterior", label: "Tires dressed" },
  { id: "windows",    cat: "Exterior", label: "Windows cleaned — inside & out" },
  { id: "vacuum",     cat: "Interior", label: "Interior vacuum completed", note: "Optional — if included in service", optional: true },
  { id: "mats",       cat: "Interior", label: "Floor mats placed back correctly" },
  { id: "seats",      cat: "Interior", label: "Seats and interior areas checked" },
  { id: "equipment",  cat: "Interior", label: "No tools, towels, or bottles left inside" },
  { id: "mat_safe",   cat: "Safety",   label: "Driver floor mat is secure — NOT touching pedals", detail: "Physically confirm mat position before leaving the vehicle", safety: true },
  { id: "pedals",     cat: "Safety",   label: "Gas & brake pedals are completely CLEAR", detail: "Look with your eyes — do not assume", safety: true },
  { id: "overspray",  cat: "Final",    label: "No overspray on nearby vehicles" },
  { id: "parked",     cat: "Final",    label: "Vehicle parked safely" },
  { id: "walkaround", cat: "Final",    label: "Final walk-around completed" },
  { id: "photos_done",cat: "Final",    label: "After-service photos taken" },
];

const CATS = [
  { id: "Exterior", label: "Exterior" },
  { id: "Interior", label: "Interior" },
  { id: "Safety",   label: "Safety Check", safety: true },
  { id: "Final",    label: "Final Walkthrough" },
];

const SEED_FLEET = {
  id: "f1",
  name: "Core Contracting, Inc.",
  vehicles: Array.from({ length: 10 }, (_, i) => ({
    id: `v${i + 1}`,
    label: `Truck #${i + 1}`,
    plate: "",
  })),
};

// ── localStorage helpers ──────────────────────────────────────────────────────
const lsGet  = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const lsSet  = (key, value)    => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const lsStr  = (key, fb = "")  => { try { return localStorage.getItem(key) || fb; } catch { return fb; } };

// ── Component ─────────────────────────────────────────────────────────────────
export default function App() {
  const [view,        setView]        = useState("home");
  const [fleets,      setFleets]      = useState(() => lsGet("zs_fleets", [SEED_FLEET]));
  const [fleet,       setFleet]       = useState(null);
  const [vehicle,     setVehicle]     = useState(null);
  const [checks,      setChecks]      = useState({});
  const [notes,       setNotes]       = useState("");
  const [photos,      setPhotos]      = useState([]);
  const [jobs,        setJobs]        = useState(() => lsGet("zs_jobs", []));
  const [tech,        setTech]        = useState(() => lsStr("zs_tech"));
  const [addMode,     setAddMode]     = useState(false);
  const [newV,        setNewV]        = useState({ label: "", plate: "" });
  const [submitting,  setSubmitting]  = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const fileRef = useRef(null);

  // ── Computed ────────────────────────────────────────────────────────────────
  const required  = CHECKLIST.filter(i => !i.optional);
  const done      = required.filter(i => checks[i.id]).length;
  const pct       = Math.round((done / required.length) * 100);
  const canContinue = done === required.length;
  const todayStr  = new Date().toDateString();
  const todayJobs = jobs.filter(j => new Date(j.ts).toDateString() === todayStr);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const saveFleets = (updated, newFleet) => {
    setFleets(updated);
    lsSet("zs_fleets", updated);
    if (newFleet) setFleet(newFleet);
  };

  const reset = () => {
    setChecks({});
    setNotes("");
    setPhotos([]);
    setSubmitError(false);
  };

  const buildPayload = (job) => {
    const inspectionResults = {};
    CHECKLIST.forEach(item => {
      inspectionResults[item.label] = job.checks[item.id]
        ? "Pass"
        : item.optional ? "N/A" : "Fail";
    });
    return {
      timestamp:      new Date(job.ts).toISOString(),
      technicianName: job.tech,
      fleetAccount:   job.fleet,
      vehicle:        job.vehicle,
      plate:          job.plate || "",
      inspectionResults,
      notes:          job.notes || "",
      status:         "Completed",
      photosTaken:    job.photos,
    };
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(false);

    const ts  = Date.now();
    const job = {
      id:      `j_${ts}`,
      fleet:   fleet.name,
      fleetId: fleet.id,
      vehicle: vehicle.label,
      plate:   vehicle.plate || "",
      tech,
      ts,
      checks:  { ...checks },
      notes,
      photos:  photos.length,
    };

    try {
      const res = await fetch(SUBMIT_URL, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(buildPayload(job)),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const updated = [job, ...jobs].slice(0, 100);
      setJobs(updated);
      lsSet("zs_jobs", updated);
      setView("confirmed");
    } catch (err) {
      console.error("Submit error:", err);
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Design tokens ────────────────────────────────────────────────────────────
  const bg      = "#080808";
  const surface = "#101010";
  const surface2= "#161616";
  const border  = "#1d1d1d";
  const text    = "#f0f0f0";
  const muted   = "#404040";
  const muted2  = "#888";
  const green   = "#22c55e";
  const orange  = "#f97316";
  const red     = "#ef4444";
  const font    = "'Inter Tight', 'Helvetica Neue', sans-serif";

  // ── Style factories ──────────────────────────────────────────────────────────
  const shell  = { fontFamily: font, background: bg, minHeight: "100vh", color: text, maxWidth: 480, margin: "0 auto", paddingBottom: 52 };
  const card   = { background: surface, border: `1px solid ${border}`, borderRadius: 12 };
  const sl     = (c) => ({ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: c || muted2, margin: "24px 0 10px" });
  const inp    = { width: "100%", background: surface, border: `1px solid ${border}`, borderRadius: 10, padding: "12px 14px", color: text, fontSize: 14, fontFamily: font, boxSizing: "border-box", outline: "none" };
  const topBar = { padding: "16px 20px", borderBottom: `1px solid ${border}`, display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, background: bg, zIndex: 10 };

  // ── Sub-components ───────────────────────────────────────────────────────────
  const Btn = ({ label, onClick, disabled, ghost, mt, loading }) => (
    <button
      onClick={disabled || loading ? undefined : onClick}
      style={{
        display: "block", width: "100%", padding: "14px 20px",
        background: ghost ? "transparent" : (disabled || loading) ? surface2 : text,
        color:      ghost ? muted2 : (disabled || loading) ? muted : "#000",
        border:     ghost ? `1px solid ${border}` : "none",
        borderRadius: 10, fontSize: 14, fontWeight: 600,
        cursor:   (disabled || loading) ? "not-allowed" : "pointer",
        fontFamily: font, opacity: (disabled || loading) ? 0.6 : 1,
        marginTop: mt || 0, transition: "opacity 0.15s",
      }}
    >
      {loading ? "Submitting…" : label}
    </button>
  );

  const Header = ({ onBack, title, sub }) => (
    <div style={topBar}>
      {onBack
        ? <button onClick={onBack} style={{ background: "none", border: "none", color: muted2, fontSize: 14, cursor: "pointer", padding: 0, flexShrink: 0, fontFamily: font }}>← Back</button>
        : <div style={{ width: 54 }} />}
      <div style={{ flex: 1, textAlign: "center" }}>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: muted2, marginTop: 2 }}>{sub}</div>}
      </div>
      <div style={{ width: 54 }} />
    </div>
  );

  // ── VIEW: HOME ───────────────────────────────────────────────────────────────
  if (view === "home") return (
    <div style={shell}>
      <div style={{ padding: "30px 20px 22px", borderBottom: `1px solid ${border}` }}>
        <div style={{ fontSize: 11, color: muted2, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8 }}>ZS Clean San Diego</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1 }}>Fleet Inspection</div>
        <div style={{ fontSize: 13, color: muted2, marginTop: 6 }}>Post-service vehicle checklist</div>
      </div>

      <div style={{ padding: "0 20px" }}>
        <div style={sl()}>Technician Name</div>
        <input
          style={inp}
          placeholder="Your name..."
          value={tech}
          onChange={e => { setTech(e.target.value); localStorage.setItem("zs_tech", e.target.value); }}
        />

        <div style={sl()}>Fleet Account</div>
        {fleets.map(f => (
          <div
            key={f.id}
            onClick={() => { if (!tech.trim()) return alert("Enter your name first."); setFleet(f); setView("vehicle"); }}
            style={{ ...card, padding: "15px 16px", marginBottom: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</div>
              <div style={{ fontSize: 12, color: muted2, marginTop: 3 }}>
                {f.vehicles.length} vehicles
                {todayJobs.filter(j => j.fleetId === f.id).length > 0 &&
                  ` · ${todayJobs.filter(j => j.fleetId === f.id).length} submitted today`}
              </div>
            </div>
            <div style={{ color: muted2, fontSize: 20 }}>›</div>
          </div>
        ))}

        {jobs.length > 0 && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={sl()}>Recent Inspections</div>
              <button
                onClick={() => setView("log")}
                style={{ background: "none", border: "none", color: muted2, fontSize: 12, cursor: "pointer", padding: 0, marginTop: 16, fontFamily: font }}
              >
                All →
              </button>
            </div>
            {jobs.slice(0, 4).map(j => (
              <div key={j.id} style={{ ...card, padding: "11px 14px", marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 14 }}>{j.vehicle} <span style={{ color: muted2 }}>· {j.fleet}</span></div>
                  <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>{j.tech} · {new Date(j.ts).toLocaleDateString()}</div>
                </div>
                <div style={{ fontSize: 13, color: green }}>✓</div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );

  // ── VIEW: LOG ────────────────────────────────────────────────────────────────
  if (view === "log") return (
    <div style={shell}>
      <Header onBack={() => setView("home")} title="Inspection Log" sub={`${jobs.length} total`} />
      <div style={{ padding: "0 20px" }}>
        {jobs.length === 0
          ? <div style={{ textAlign: "center", padding: 60, color: muted }}>No inspections logged yet.</div>
          : jobs.map(j => (
            <div key={j.id} style={{ ...card, padding: "14px 16px", marginTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{j.vehicle}</div>
                <div style={{ fontSize: 12, color: green, fontWeight: 600 }}>✓ Submitted</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
                {[
                  ["Fleet",  j.fleet],
                  ["Tech",   j.tech],
                  ["Date",   new Date(j.ts).toLocaleDateString()],
                  ["Time",   new Date(j.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })],
                  ["Photos", `${j.photos}`],
                  ["Plate",  j.plate || "—"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: 10, color: muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>{k}</div>
                    <div style={{ fontSize: 13, marginTop: 2 }}>{v}</div>
                  </div>
                ))}
              </div>
              {j.notes && (
                <div style={{ borderTop: `1px solid ${border}`, marginTop: 10, paddingTop: 10 }}>
                  <div style={{ fontSize: 10, color: muted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Notes</div>
                  <div style={{ fontSize: 13, lineHeight: 1.6 }}>{j.notes}</div>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );

  // ── VIEW: VEHICLE SELECT ─────────────────────────────────────────────────────
  if (view === "vehicle") return (
    <div style={shell}>
      <Header onBack={() => { setFleet(null); setView("home"); }} title={fleet.name} sub="Select vehicle" />
      <div style={{ padding: "0 20px" }}>
        <div style={sl()}>Vehicles</div>
        {fleet.vehicles.map(v => {
          const isDone = todayJobs.some(j => j.vehicle === v.label && j.fleetId === fleet.id);
          return (
            <div
              key={v.id}
              onClick={() => { reset(); setVehicle(v); setView("checklist"); }}
              style={{ ...card, padding: "14px 16px", marginBottom: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", opacity: isDone ? 0.5 : 1, transition: "opacity 0.15s" }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{v.label}</div>
                {v.plate && <div style={{ fontSize: 12, color: muted2, marginTop: 2 }}>{v.plate}</div>}
                {isDone && <div style={{ fontSize: 11, color: green, marginTop: 3 }}>✓ Submitted today</div>}
              </div>
              <div style={{ color: isDone ? green : muted2, fontSize: isDone ? 16 : 20 }}>{isDone ? "✓" : "›"}</div>
            </div>
          );
        })}

        {addMode ? (
          <div style={{ ...card, padding: "16px", marginTop: 8 }}>
            <div style={sl()}>Add Vehicle</div>
            <input
              style={inp}
              placeholder="Label (e.g. Truck #11)"
              value={newV.label}
              onChange={e => setNewV(p => ({ ...p, label: e.target.value }))}
            />
            <input
              style={{ ...inp, marginTop: 8 }}
              placeholder="Plate # (optional)"
              value={newV.plate}
              onChange={e => setNewV(p => ({ ...p, plate: e.target.value }))}
            />
            <Btn mt={12} label="Add Vehicle" disabled={!newV.label.trim()} onClick={() => {
              const v = { id: `v_${Date.now()}`, ...newV };
              const updated = fleets.map(f => f.id === fleet.id ? { ...f, vehicles: [...f.vehicles, v] } : f);
              saveFleets(updated, updated.find(f => f.id === fleet.id));
              setNewV({ label: "", plate: "" });
              setAddMode(false);
            }} />
            <Btn mt={8} ghost label="Cancel" onClick={() => setAddMode(false)} />
          </div>
        ) : (
          <Btn mt={8} ghost label="+ Add Vehicle" onClick={() => setAddMode(true)} />
        )}
      </div>
    </div>
  );

  // ── VIEW: CHECKLIST ──────────────────────────────────────────────────────────
  if (view === "checklist") return (
    <div style={shell}>
      <Header onBack={() => setView("vehicle")} title={vehicle.label} sub={fleet.name} />

      <div style={{ padding: "10px 20px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: muted2, marginBottom: 6 }}>
          <span style={{ letterSpacing: "0.1em", textTransform: "uppercase", color: muted }}>Progress</span>
          <span style={{ color: pct === 100 ? green : muted2 }}>{done} / {required.length}</span>
        </div>
        <div style={{ height: 3, background: border, borderRadius: 2, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? green : "#2a2a2a", borderRadius: 2, transition: "width 0.3s ease" }} />
        </div>
      </div>

      <div style={{ padding: "0 20px" }}>
        {CATS.map(cat => (
          <div key={cat.id}>
            <div style={{ ...sl(cat.safety ? orange : muted2), display: "flex", alignItems: "center", gap: 5 }}>
              {cat.safety && "⚠ "}{cat.label}
            </div>

            {cat.safety && (
              <div style={{ background: "#0f0500", border: `1px solid ${orange}20`, borderRadius: 10, padding: "11px 14px", marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: orange, lineHeight: 1.65 }}>
                  A previous service had a floor mat placed over the gas pedal after cleaning — this nearly caused a serious accident. These checks are <strong style={{ fontWeight: 700 }}>mandatory</strong> before any vehicle can be marked complete.
                </div>
              </div>
            )}

            {CHECKLIST.filter(i => i.cat === cat.id).map(item => {
              const checked  = !!checks[item.id];
              const isSafety = cat.safety;
              return (
                <div
                  key={item.id}
                  onClick={() => setChecks(p => ({ ...p, [item.id]: !p[item.id] }))}
                  style={{
                    display: "flex", alignItems: "flex-start", gap: 13, padding: "12px 14px",
                    background: checked ? (isSafety ? "#110400" : "#061006") : surface,
                    border: `1px solid ${checked ? (isSafety ? orange + "30" : green + "28") : border}`,
                    borderRadius: 10, marginBottom: 7, cursor: "pointer",
                    transition: "background 0.15s, border-color 0.15s",
                  }}
                >
                  <div style={{
                    width: 22, height: 22, borderRadius: 6, flexShrink: 0, marginTop: 1,
                    border: `2px solid ${checked ? (isSafety ? orange : green) : border}`,
                    background: checked ? (isSafety ? orange : green) : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.15s",
                  }}>
                    {checked && <span style={{ color: "#fff", fontSize: 11, fontWeight: 800 }}>✓</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: isSafety ? 600 : 400, color: checked ? (isSafety ? orange : green) : text, lineHeight: 1.4, transition: "color 0.15s" }}>
                      {item.label}
                    </div>
                    {item.detail && <div style={{ fontSize: 12, color: muted2, marginTop: 3, lineHeight: 1.5 }}>{item.detail}</div>}
                    {item.note  && <div style={{ fontSize: 11, color: muted,  marginTop: 3 }}>{item.note}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        <div style={{ marginTop: 12 }}>
          <Btn
            label={canContinue ? "Continue to Notes & Photos →" : `${required.length - done} item${required.length - done !== 1 ? "s" : ""} remaining`}
            disabled={!canContinue}
            onClick={() => setView("notes")}
          />
          {!canContinue && (
            <div style={{ textAlign: "center", fontSize: 12, color: muted, marginTop: 8 }}>Complete all required items to continue</div>
          )}
        </div>
      </div>
    </div>
  );

  // ── VIEW: NOTES & PHOTOS ─────────────────────────────────────────────────────
  if (view === "notes") return (
    <div style={shell}>
      <Header onBack={() => setView("checklist")} title="Notes & Photos" sub={`${vehicle.label} · ${fleet.name}`} />
      <div style={{ padding: "0 20px" }}>
        <div style={sl()}>Notes / Issues</div>
        <textarea
          style={{ ...inp, height: 110, resize: "none", lineHeight: 1.65 }}
          placeholder="Damage observed, issues to report, follow-up items..."
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />

        <div style={sl()}>After-Service Photos</div>
        <div
          onClick={() => fileRef.current?.click()}
          style={{ ...card, padding: "22px 20px", textAlign: "center", cursor: "pointer", marginBottom: 12, borderStyle: "dashed" }}
        >
          <div style={{ fontSize: 26, marginBottom: 8 }}>📷</div>
          <div style={{ fontSize: 14, color: text }}>Tap to add photos</div>
          <div style={{ fontSize: 12, color: muted2, marginTop: 3 }}>Select multiple at once</div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: "none" }}
          onChange={e => {
            Array.from(e.target.files).forEach(file => {
              const r = new FileReader();
              r.onload = ev => setPhotos(p => [...p, { name: file.name, src: ev.target.result }]);
              r.readAsDataURL(file);
            });
            e.target.value = "";
          }}
        />

        {photos.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 16 }}>
            {photos.map((p, i) => (
              <div key={i} style={{ position: "relative", aspectRatio: "1" }}>
                <img src={p.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
                <button
                  onClick={e => { e.stopPropagation(); setPhotos(prev => prev.filter((_, j) => j !== i)); }}
                  style={{ position: "absolute", top: 5, right: 5, background: "rgba(0,0,0,0.75)", border: "none", borderRadius: "50%", width: 22, height: 22, color: "#fff", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <Btn label="Review & Submit →" onClick={() => setView("review")} />
      </div>
    </div>
  );

  // ── VIEW: REVIEW ─────────────────────────────────────────────────────────────
  if (view === "review") return (
    <div style={shell}>
      <Header onBack={() => { setSubmitError(false); setView("notes"); }} title="Review & Submit" sub="Confirm before submitting" />
      <div style={{ padding: "0 20px" }}>
        <div style={sl()}>Summary</div>
        <div style={{ ...card, padding: "0 16px", marginBottom: 12 }}>
          {[
            ["Fleet",      fleet.name],
            ["Vehicle",    vehicle.label],
            ["Plate",      vehicle.plate || "—"],
            ["Technician", tech || "—"],
            ["Checklist",  `${done}/${required.length} items ✓`],
            ["Photos",     `${photos.length}`],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0", borderBottom: `1px solid ${border}` }}>
              <span style={{ fontSize: 11, color: muted2, letterSpacing: "0.08em", textTransform: "uppercase" }}>{k}</span>
              <span style={{ fontSize: 14 }}>{v}</span>
            </div>
          ))}
          {notes && (
            <div style={{ padding: "11px 0" }}>
              <div style={{ fontSize: 10, color: muted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 5 }}>Notes</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>{notes}</div>
            </div>
          )}
        </div>

        <div style={{ background: "#0c0400", border: `1px solid ${orange}20`, borderRadius: 12, padding: "12px 16px", marginBottom: 16, display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>✅</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: orange, marginBottom: 3 }}>Safety Confirmed</div>
            <div style={{ fontSize: 12, color: muted2, lineHeight: 1.55 }}>Driver-side floor mat secured · Gas & brake pedals cleared · Walk-around complete</div>
          </div>
        </div>

        {submitError && (
          <div style={{ background: "#180000", border: `1px solid ${red}28`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
            <div style={{ fontSize: 14, color: red, fontWeight: 500 }}>Submission failed. Please try again.</div>
          </div>
        )}

        <Btn label="Submit Inspection" loading={submitting} onClick={handleSubmit} />
        <Btn mt={8} ghost label="← Back" onClick={() => { setSubmitError(false); setView("notes"); }} />
      </div>
    </div>
  );

  // ── VIEW: CONFIRMED ──────────────────────────────────────────────────────────
  if (view === "confirmed") return (
    <div style={{ ...shell, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: green, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, color: "#000", fontWeight: 800, marginBottom: 24 }}>
          ✓
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 8 }}>All Clear</div>
        <div style={{ fontSize: 14, color: green, marginBottom: 22 }}>Inspection submitted successfully.</div>
        <div style={{ fontSize: 15, color: muted2, marginBottom: 4 }}>{vehicle?.label} — {fleet?.name}</div>
        <div style={{ fontSize: 13, color: muted, marginBottom: 4 }}>Logged by {tech}</div>
        <div style={{ fontSize: 12, color: muted, marginBottom: 48 }}>
          {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>

        <div style={{ width: "100%", maxWidth: 320 }}>
          <Btn label="Next Vehicle →" onClick={() => { reset(); setVehicle(null); setView("vehicle"); }} />
          <Btn mt={10} ghost label="Back to Home" onClick={() => { reset(); setVehicle(null); setFleet(null); setView("home"); }} />
        </div>
      </div>
    </div>
  );

  return null;
}
