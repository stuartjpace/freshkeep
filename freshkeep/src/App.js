import React from "react";
import { useState, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://jnglhelddogmanxdphtc.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpuZ2xoZWxkZG9nbWFueGRwaHRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNzYxMzMsImV4cCI6MjA4ODc1MjEzM30.tswYPt91HsSzW3BOlQ3MZR7iPHSs1efqmXMSPb7kui4";

// Minimal Supabase REST client (no SDK needed)
const sb = {
  async signUp(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: JSON.stringify({ email, password }),
    });
    return r.json();
  },
  async signIn(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: JSON.stringify({ email, password }),
    });
    return r.json();
  },
  async signOut(token) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    });
  },
  async getItems(token) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/inventory?select=*&order=expiry.asc`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    });
    return r.json();
  },
  async addItem(token, item) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/inventory`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, Prefer: "return=representation" },
      body: JSON.stringify(item),
    });
    return r.json();
  },
  async updateItem(token, id, item) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/inventory?id=eq.${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, Prefer: "return=representation" },
      body: JSON.stringify(item),
    });
    return r.json();
  },
  async deleteItem(token, id) {
    await fetch(`${SUPABASE_URL}/rest/v1/inventory?id=eq.${id}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    });
  },
};

const CATEGORIES = ["Dairy", "Meat", "Produce", "Leftovers", "Condiments", "Beverages", "Grains", "Other"];

function daysUntil(expiry) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(expiry); exp.setHours(0, 0, 0, 0);
  return Math.round((exp - today) / 86400000);
}

function expiryStatus(expiry) {
  const d = daysUntil(expiry);
  if (d < 0) return "expired";
  if (d <= 3) return "soon";
  return "fresh";
}

function StatusBadge({ expiry }) {
  const d = daysUntil(expiry);
  const s = expiryStatus(expiry);
  const cfg = {
    expired: { bg: "#fee2e2", color: "#991b1b", text: "Expired" },
    soon: { bg: "#fef3c7", color: "#92400e", text: d === 0 ? "Today!" : `${d}d left` },
    fresh: { bg: "#d1fae5", color: "#065f46", text: `${d}d` },
  }[s];
  return <span style={{ background: cfg.bg, color: cfg.color, padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{cfg.text}</span>;
}

// ─── Auth Screen ───────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handle = async () => {
    if (!email || !password) { setError("Please enter email and password."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const data = mode === "signin" ? await sb.signIn(email, password) : await sb.signUp(email, password);
      if (data.access_token) {
        onAuth({ token: data.access_token, user: data.user });
      } else if (data.error_description || data.msg || data.error || data.message) {
        setError(data.error_description || data.msg || data.error || data.message);
      } else if (mode === "signup" && (data.id || data.user)) {
        setMessage("Check your email to confirm your account, then sign in.");
        setMode("signin");
      } else {
        setError("Unexpected: " + JSON.stringify(data).slice(0, 200));
      }
    } catch (e) { setError("Network error: " + e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f2318", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 16 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap'); * { box-sizing: border-box; } input:focus { outline: none; border-color: #3d7a4f !important; box-shadow: 0 0 0 3px rgba(61,122,79,0.2); }`}</style>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 52, marginBottom: 8 }}>🥬</div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: "#e8f5e9", fontSize: 32, margin: "0 0 6px", fontWeight: 800 }}>FreshKeep</h1>
          <p style={{ color: "#6aaa7a", margin: 0, fontSize: 14 }}>Your cross-device food inventory</p>
        </div>
        <div style={{ background: "#1a3328", borderRadius: 16, padding: 28, border: "1px solid #2a4a38" }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#0f2318", padding: 4, borderRadius: 10 }}>
            {[["signin", "Sign In"], ["signup", "Create Account"]].map(([m, l]) => (
              <button key={m} onClick={() => { setMode(m); setError(""); setMessage(""); }}
                style={{ flex: 1, padding: "8px", border: "none", borderRadius: 7, fontFamily: "inherit", fontWeight: 600, fontSize: 13, cursor: "pointer", background: mode === m ? "#3d7a4f" : "transparent", color: mode === m ? "white" : "#6aaa7a", transition: "all 0.15s" }}>
                {l}
              </button>
            ))}
          </div>
          {["Email", "Password"].map((label) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: "#6aaa7a", display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</label>
              <input type={label === "Password" ? "password" : "email"}
                value={label === "Email" ? email : password}
                onChange={e => label === "Email" ? setEmail(e.target.value) : setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handle()}
                placeholder={label === "Email" ? "you@example.com" : "••••••••"}
                style={{ width: "100%", padding: "11px 14px", background: "#0f2318", border: "1.5px solid #2a4a38", borderRadius: 9, color: "#e8f5e9", fontFamily: "inherit", fontSize: 14, transition: "all 0.15s" }} />
            </div>
          ))}
          {error && <p style={{ color: "#f87171", fontSize: 13, margin: "0 0 12px", background: "#2a1a1a", padding: "8px 12px", borderRadius: 7 }}>{error}</p>}
          {message && <p style={{ color: "#6ee7b7", fontSize: 13, margin: "0 0 12px", background: "#0f2e20", padding: "8px 12px", borderRadius: 7 }}>{message}</p>}
          <button onClick={handle} disabled={loading}
            style={{ width: "100%", padding: "12px", background: loading ? "#2d5a3a" : "#3d7a4f", color: "white", border: "none", borderRadius: 9, fontFamily: "inherit", fontWeight: 700, fontSize: 15, cursor: loading ? "default" : "pointer", transition: "all 0.15s", marginTop: 4 }}>
            {loading ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(() => {
    try { const s = localStorage.getItem("fk-session"); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ name: "", location: "fridge", quantity: "", expiry: "", category: "Other" });
  const [filterLocation, setFilterLocation] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("expiry");
  const [activeTab, setActiveTab] = useState("inventory");
  const [recipeResult, setRecipeResult] = useState(null);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const handleAuth = (sess) => {
    setSession(sess);
    try { localStorage.setItem("fk-session", JSON.stringify(sess)); } catch {}
  };

  const handleSignOut = async () => {
    if (session?.token) await sb.signOut(session.token);
    setSession(null); setItems([]);
    try { localStorage.removeItem("fk-session"); } catch {}
  };

  const loadItems = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const data = await sb.getItems(session.token);
      if (Array.isArray(data)) setItems(data);
      else if (data?.code === "PGRST301" || data?.message?.includes("JWT")) { handleSignOut(); }
    } catch {}
    setLoading(false);
  }, [session]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const flash = (msg) => { setSyncMsg(msg); setTimeout(() => setSyncMsg(""), 2500); };

  const handleSubmit = async () => {
    if (!form.name || !form.expiry) return;
    setSaving(true);
    const payload = { ...form, user_id: session.user?.id };
    try {
      if (editingItem) {
        await sb.updateItem(session.token, editingItem.id, payload);
        flash("✓ Saved");
      } else {
        await sb.addItem(session.token, payload);
        flash("✓ Added");
      }
      await loadItems();
    } catch { flash("Error saving"); }
    setSaving(false);
    setShowForm(false); setEditingItem(null);
    setForm({ name: "", location: "fridge", quantity: "", expiry: "", category: "Other" });
  };

  const handleEdit = (item) => {
    setForm({ name: item.name, location: item.location, quantity: item.quantity || "", expiry: item.expiry, category: item.category });
    setEditingItem(item); setShowForm(true); setActiveTab("inventory");
  };

  const handleDelete = async (id) => {
    setSaving(true);
    await sb.deleteItem(session.token, id);
    await loadItems(); flash("✓ Deleted");
    setSaving(false);
  };

  const handleCancel = () => {
    setShowForm(false); setEditingItem(null);
    setForm({ name: "", location: "fridge", quantity: "", expiry: "", category: "Other" });
  };

  const getRecipes = useCallback(async () => {
    setRecipeLoading(true); setRecipeResult(null);
    const urgent = items.filter(i => daysUntil(i.expiry) >= 0 && daysUntil(i.expiry) <= 5)
      .map(i => `${i.name} (${i.quantity || "some"}, ${daysUntil(i.expiry)}d left)`);
    const other = items.filter(i => daysUntil(i.expiry) > 5).map(i => `${i.name} (${i.quantity || "some"})`);
    const prompt = `I need to use up food before it expires. Suggest 3 practical recipes.\n\nEXPIRING SOON:\n${urgent.join("\n") || "None"}\n\nOTHER INGREDIENTS:\n${other.join("\n") || "None"}\n\nFor each: bold recipe name, which expiring items it uses, 3-5 step summary, estimated time.`;
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: prompt }] }),
      });
      const data = await res.json();
      setRecipeResult(data.content?.map(b => b.text || "").join("") || "No suggestions returned.");
    } catch { setRecipeResult("Couldn't fetch recipes. Please try again."); }
    setRecipeLoading(false);
  }, [items]);

  const filtered = items
    .filter(i => filterLocation === "all" || i.location === filterLocation)
    .filter(i => filterStatus === "all" || expiryStatus(i.expiry) === filterStatus)
    .sort((a, b) => {
      if (sortBy === "expiry") return new Date(a.expiry) - new Date(b.expiry);
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return a.category.localeCompare(b.category);
    });

  const expiredCount = items.filter(i => expiryStatus(i.expiry) === "expired").length;
  const soonCount = items.filter(i => expiryStatus(i.expiry) === "soon").length;

  const formatRecipes = (text) => text.split("\n").map((line, i) => {
    const html = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    if (line.startsWith("##")) return <h3 key={i} style={{ color: "#1e3a2f", fontSize: 15, fontWeight: 800, margin: "18px 0 4px", fontFamily: "'Playfair Display', serif" }}>{line.replace(/^#+\s*/, "")}</h3>;
    if (line.trim() === "") return <br key={i} />;
    return <p key={i} style={{ margin: "3px 0", lineHeight: 1.65, fontSize: 14 }} dangerouslySetInnerHTML={{ __html: html }} />;
  });

  if (!session) return <AuthScreen onAuth={handleAuth} />;

  const inputStyle = { width: "100%", padding: "10px 12px", border: "1.5px solid #c5d8c5", borderRadius: 8, fontFamily: "inherit", fontSize: 14, transition: "all 0.15s", outline: "none" };
  const selectStyle = { ...inputStyle, background: "white", cursor: "pointer" };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f0", fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#1a2e1a" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus { border-color: #3d7a4f !important; box-shadow: 0 0 0 3px rgba(61,122,79,0.15); outline: none; }
        .item-row:hover { background: #f5fbf5 !important; }
        .btn-p:hover { background: #2d6b3f !important; transform: translateY(-1px); }
        .btn-g:hover { background: #e8f0e9 !important; }
        .btn-d:hover { background: #fee2e2 !important; color: #991b1b !important; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#1e3a2f", padding: "0 20px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>🥬</span>
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: "#e8f5e9", fontWeight: 800 }}>FreshKeep</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {syncMsg && <span style={{ color: "#6ee7b7", fontSize: 13, fontWeight: 600 }}>{syncMsg}</span>}
            {expiredCount > 0 && <span style={{ background: "#fee2e2", color: "#991b1b", padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>⚠ {expiredCount} expired</span>}
            {soonCount > 0 && <span style={{ background: "#fef3c7", color: "#92400e", padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>⏱ {soonCount} soon</span>}
            <button onClick={handleSignOut} style={{ padding: "5px 12px", background: "transparent", border: "1px solid #3a6a4a", borderRadius: 7, color: "#6aaa7a", fontFamily: "inherit", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Sign Out</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 18, background: "#e2ece2", padding: 4, borderRadius: 12, width: "fit-content" }}>
          {[["inventory", "📦 Inventory"], ["recipes", "🍳 Recipes"]].map(([tab, label]) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ padding: "7px 18px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: "inherit", fontWeight: 600, fontSize: 13, transition: "all 0.15s", background: activeTab === tab ? "white" : "transparent", color: activeTab === tab ? "#1e3a2f" : "#4a6b4a", boxShadow: activeTab === tab ? "0 1px 4px rgba(0,0,0,0.1)" : "none" }}>
              {label}
            </button>
          ))}
        </div>

        {activeTab === "inventory" && (
          <>
            {/* Controls */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
              {[
                { val: filterLocation, set: setFilterLocation, opts: [["all", "All locations"], ["fridge", "🧊 Fridge"], ["freezer", "❄️ Freezer"]] },
                { val: filterStatus, set: setFilterStatus, opts: [["all", "All items"], ["expired", "Expired"], ["soon", "Expiring soon"], ["fresh", "Fresh"]] },
                { val: sortBy, set: setSortBy, opts: [["expiry", "Sort: Expiry"], ["name", "Sort: Name"], ["category", "Sort: Category"]] },
              ].map(({ val, set, opts }, i) => (
                <select key={i} value={val} onChange={e => set(e.target.value)}
                  style={{ padding: "7px 11px", borderRadius: 8, border: "1.5px solid #c5d8c5", background: "white", fontFamily: "inherit", fontSize: 13, fontWeight: 500, color: "#1a2e1a", cursor: "pointer", outline: "none" }}>
                  {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              ))}
              <div style={{ flex: 1 }} />
              <button className="btn-p" onClick={() => { setShowForm(true); setEditingItem(null); setForm({ name: "", location: "fridge", quantity: "", expiry: "", category: "Other" }); }}
                style={{ padding: "7px 16px", background: "#3d7a4f", color: "white", border: "none", borderRadius: 8, fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all 0.15s" }}>
                + Add Item
              </button>
              <button className="btn-g" onClick={loadItems}
                style={{ padding: "7px 12px", background: "white", color: "#3d7a4f", border: "1.5px solid #c5d8c5", borderRadius: 8, fontFamily: "inherit", fontWeight: 600, fontSize: 13, cursor: "pointer", transition: "all 0.15s" }}>
                ↻
              </button>
            </div>

            {/* Form */}
            {showForm && (
              <div style={{ background: "white", border: "1.5px solid #b8d4b8", borderRadius: 14, padding: 20, marginBottom: 14, boxShadow: "0 4px 20px rgba(30,58,47,0.08)" }}>
                <h3 style={{ margin: "0 0 14px", fontFamily: "'Playfair Display', serif", fontSize: 16, color: "#1e3a2f" }}>
                  {editingItem ? "Edit Item" : "Add New Item"}
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ gridColumn: "1/-1" }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Item Name *</label>
                    <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Greek Yogurt" style={inputStyle} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Location</label>
                    <select value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} style={selectStyle}>
                      <option value="fridge">🧊 Fridge</option>
                      <option value="freezer">❄️ Freezer</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Category</label>
                    <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={selectStyle}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Quantity</label>
                    <input value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder="e.g. 2 cups" style={inputStyle} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Expiry Date *</label>
                    <input type="date" value={form.expiry} onChange={e => setForm(f => ({ ...f, expiry: e.target.value }))} style={inputStyle} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                  <button className="btn-p" onClick={handleSubmit} disabled={saving}
                    style={{ padding: "9px 18px", background: saving ? "#7aaa8a" : "#3d7a4f", color: "white", border: "none", borderRadius: 8, fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: saving ? "default" : "pointer", transition: "all 0.15s" }}>
                    {saving ? "Saving…" : editingItem ? "Save Changes" : "Add to Inventory"}
                  </button>
                  <button className="btn-g" onClick={handleCancel}
                    style={{ padding: "9px 14px", background: "transparent", color: "#4a6b4a", border: "1.5px solid #c5d8c5", borderRadius: 8, fontFamily: "inherit", fontWeight: 600, fontSize: 13, cursor: "pointer", transition: "all 0.15s" }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* List */}
            <div style={{ background: "white", borderRadius: 14, border: "1.5px solid #c5d8c5", overflow: "hidden", boxShadow: "0 2px 12px rgba(30,58,47,0.06)" }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: "center", color: "#6b8f6b" }}>Loading your inventory…</div>
              ) : filtered.length === 0 ? (
                <div style={{ padding: 48, textAlign: "center", color: "#6b8f6b" }}>
                  <div style={{ fontSize: 40, marginBottom: 10 }}>🥗</div>
                  <p style={{ fontWeight: 600, margin: "0 0 4px" }}>No items found</p>
                  <p style={{ fontSize: 13, margin: 0 }}>Adjust filters or add something new</p>
                </div>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 100px 80px 80px", padding: "9px 16px", background: "#f0f7f0", borderBottom: "1px solid #dceadc" }}>
                    {["Item", "Location", "Category", "Qty", ""].map((h, i) => (
                      <span key={i} style={{ fontSize: 11, fontWeight: 700, color: "#4a6b4a", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</span>
                    ))}
                  </div>
                  {filtered.map((item, idx) => (
                    <div key={item.id} className="item-row"
                      style={{ display: "grid", gridTemplateColumns: "1fr 90px 100px 80px 80px", padding: "11px 16px", borderBottom: idx < filtered.length - 1 ? "1px solid #edf4ed" : "none", alignItems: "center", background: expiryStatus(item.expiry) === "expired" ? "#fff9f9" : "white", transition: "background 0.12s" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                        <div style={{ marginTop: 3 }}><StatusBadge expiry={item.expiry} /></div>
                      </div>
                      <span style={{ fontSize: 13, color: "#3a5a3a" }}>{item.location === "fridge" ? "🧊 Fridge" : "❄️ Freezer"}</span>
                      <span style={{ fontSize: 13, color: "#3a5a3a" }}>{item.category}</span>
                      <span style={{ fontSize: 13, color: "#3a5a3a" }}>{item.quantity || "—"}</span>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button className="btn-g" onClick={() => handleEdit(item)}
                          style={{ padding: "4px 8px", border: "1px solid #c5d8c5", borderRadius: 6, background: "transparent", fontSize: 12, cursor: "pointer", fontFamily: "inherit", color: "#3d7a4f", fontWeight: 600, transition: "all 0.12s" }}>Edit</button>
                        <button className="btn-d" onClick={() => handleDelete(item.id)}
                          style={{ padding: "4px 8px", border: "1px solid #fca5a5", borderRadius: 6, background: "transparent", fontSize: 12, cursor: "pointer", fontFamily: "inherit", color: "#dc2626", fontWeight: 600, transition: "all 0.12s" }}>✕</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
            <p style={{ fontSize: 12, color: "#6b8f6b", marginTop: 8, textAlign: "right" }}>{items.length} items · synced to Supabase ☁️</p>
          </>
        )}

        {activeTab === "recipes" && (
          <div style={{ background: "white", borderRadius: 14, border: "1.5px solid #c5d8c5", padding: 24, boxShadow: "0 2px 12px rgba(30,58,47,0.06)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, margin: "0 0 4px", color: "#1e3a2f" }}>Recipe Suggestions</h2>
                <p style={{ fontSize: 13, color: "#4a6b4a", margin: 0 }}>AI recipes prioritizing items expiring soon.</p>
              </div>
              <button className="btn-p" onClick={getRecipes} disabled={recipeLoading}
                style={{ padding: "10px 18px", background: recipeLoading ? "#7aaa8a" : "#3d7a4f", color: "white", border: "none", borderRadius: 9, fontFamily: "inherit", fontWeight: 700, fontSize: 14, cursor: recipeLoading ? "default" : "pointer", transition: "all 0.15s" }}>
                {recipeLoading ? "⏳ Finding recipes…" : "🍳 Suggest Recipes"}
              </button>
            </div>
            {!recipeResult && !recipeLoading && (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#6b8f6b" }}>
                <div style={{ fontSize: 48, marginBottom: 10 }}>🍽️</div>
                <p style={{ fontWeight: 600, margin: "0 0 4px" }}>Ready to cook?</p>
                <p style={{ fontSize: 13, margin: 0 }}>{soonCount > 0 ? `${soonCount} item${soonCount > 1 ? "s" : ""} expiring soon — let's use them up!` : "Get recipe ideas from your current inventory."}</p>
              </div>
            )}
            {recipeLoading && (
              <div style={{ textAlign: "center", padding: 40, color: "#4a6b4a" }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>🌿</div>
                <p style={{ fontWeight: 600 }}>Cooking up ideas…</p>
              </div>
            )}
            {recipeResult && <div style={{ borderTop: "1px solid #edf4ed", paddingTop: 20 }}>{formatRecipes(recipeResult)}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
