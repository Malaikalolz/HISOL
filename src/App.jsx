import { useState, useEffect, useMemo } from "react";
import {
  Home, Users, UserSearch, Mail, Globe, Plus, X, Check, ArrowRight,
  Calendar, Wallet, ShieldCheck, RefreshCcw, Trash2, Settings,
  MessageCircle, Receipt, ListOrdered, Send, ChevronDown, Sparkles,
  Lock, LogOut, UserPlus
} from "lucide-react";

/* ---------------------------------------------------------------
   Design tokens
---------------------------------------------------------------- */
const C = {
  ink: "#0E2138",
  navyDeep: "#081527",
  navy: "#13345C",
  navyHover: "#0E2748",
  teal: "#2E9C8F",
  blue: "#3D79B0",
  mist: "#F4F7F9",
  paper: "#FFFFFF",
  line: "#E1E7EC",
  lineSoft: "#EBF0F3",
  slate: "#5C6B7A",
  slateLight: "#8A97A4",
  gold: "#D89A3E",
  goldDeep: "#8A5E1E",
  goldLight: "#FBF0DD",
  tealLight: "#E3F3F0",
  blueLight: "#E7F0F8",
  danger: "#B5453D",
};

const FONT_DISPLAY = "'Big Shoulders Display', sans-serif";
const FONT_BODY = "'Inter', sans-serif";

function useFonts() {
  useEffect(() => {
    const id = "hisol-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800;900&family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);
}

/* ---------------------------------------------------------------
   Helpers
---------------------------------------------------------------- */
const money = (n) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const fmtDate = (d) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function addInterval(date, freq, times = 1) {
  const d = new Date(date);
  if (freq === "Weekly") d.setDate(d.getDate() + 7 * times);
  else if (freq === "Biweekly") d.setDate(d.getDate() + 14 * times);
  else d.setMonth(d.getMonth() + times);
  return d;
}

function initials(name) {
  return name.trim().slice(0, 2).toUpperCase();
}

function makeSol({ name, contribution, frequency, startDate, members, payFirstIdx, keeper }) {
  const order = [...members];
  if (payFirstIdx > 0) {
    const [chosen] = order.splice(payFirstIdx, 1);
    order.unshift(chosen);
  }
  const cycles = order.length;
  const contributions = {};
  for (let c = 0; c < cycles; c++) {
    contributions[c] = {};
    order.forEach((m) => (contributions[c][m] = false));
  }
  return {
    id: crypto.randomUUID(),
    name,
    contribution: Number(contribution),
    frequency,
    startDate,
    order,
    keeper: keeper || null,
    currentCycle: 0,
    contributions,
    ledger: [],
    messages: [],
  };
}

function useSolMath(sol) {
  return useMemo(() => {
    const members = sol.order.length;
    const perCycle = sol.contribution;
    const payout = perCycle * members;
    const totalPool = payout * members;
    const ends = addInterval(sol.startDate, sol.frequency, members);
    const drawer = sol.order[sol.currentCycle];
    const nextPayoutDate = addInterval(sol.startDate, sol.frequency, sol.currentCycle);
    const collected = Object.values(sol.contributions[sol.currentCycle] || {}).filter(Boolean).length * perCycle;
    const outstanding = payout - collected;
    const overallProgress = Math.round((sol.currentCycle / members) * 100);
    const cycleProgress = Math.round((collected / payout) * 100);
    const reliability = {};
    sol.order.forEach((m) => {
      let paidCount = 0;
      let dueCount = 0;
      for (let c = 0; c < sol.currentCycle; c++) {
        dueCount++;
        if (sol.contributions[c]?.[m]) paidCount++;
      }
      reliability[m] = dueCount === 0 ? 0 : Math.round((paidCount / dueCount) * 100);
    });
    return { members, perCycle, payout, totalPool, ends, drawer, nextPayoutDate, collected, outstanding, overallProgress, cycleProgress, reliability };
  }, [sol]);
}

/* ---------------------------------------------------------------
   Small UI atoms
---------------------------------------------------------------- */
function Pill({ children, tone = "ghost", style }) {
  const tones = {
    ghost: { background: C.paper, border: `1px solid ${C.line}`, color: C.slate },
    dark: { background: C.navy, color: "#fff" },
    teal: { background: C.tealLight, color: "#1E6359" },
    gold: { background: C.goldLight, color: C.goldDeep },
  };
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "6px 14px", borderRadius: 999, fontSize: 13, fontWeight: 600,
        letterSpacing: 0.2, whiteSpace: "nowrap", ...tones[tone], ...style,
      }}
    >
      {children}
    </span>
  );
}

function Button({ children, onClick, variant = "primary", icon: Icon, style, type = "button", disabled }) {
  const variants = {
    primary: { background: disabled ? "#9AA9B6" : C.navy, color: "#fff", border: "none" },
    ghost: { background: "transparent", color: C.navy, border: `1px solid ${C.line}` },
    tealSolid: { background: disabled ? "#9AA9B6" : C.teal, color: "#fff", border: "none" },
    subtle: { background: C.mist, color: C.ink, border: `1px solid ${C.line}` },
    danger: { background: "transparent", color: C.danger, border: `1px solid #EAD3D0` },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
        padding: "12px 22px", borderRadius: 999, fontSize: 14, fontWeight: 700,
        letterSpacing: 0.3, cursor: disabled ? "not-allowed" : "pointer",
        transition: "transform .12s ease, opacity .12s ease", fontFamily: FONT_BODY,
        ...variants[variant], ...style,
      }}
      onMouseDown={(e) => !disabled && (e.currentTarget.style.transform = "scale(0.97)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
    >
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{ display: "block", fontSize: 14, fontWeight: 700, color: C.ink, marginBottom: 8 }}>
        {label}
      </label>
      {children}
      {hint && <p style={{ fontSize: 12, color: C.slateLight, marginTop: 6 }}>{hint}</p>}
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "12px 14px", borderRadius: 10, border: `1px solid ${C.line}`,
  background: C.mist, fontSize: 15, color: C.ink, fontFamily: FONT_BODY, outline: "none",
  boxSizing: "border-box",
};

/* ---------------------------------------------------------------
   Nav
---------------------------------------------------------------- */
function NavBar({ view, setView, user, onOpenSignIn, onSignOut }) {
  const items = [
    { id: "home", label: "Home" },
    { id: "dashboard", label: "My Sòls" },
    { id: "people", label: "People" },
    { id: "contact", label: "Contact" },
  ];
  return (
    <div style={{ borderBottom: `1px solid ${C.line}`, background: C.paper, position: "sticky", top: 0, zIndex: 30 }}>
      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
        <div
          onClick={() => setView("home")}
          style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}
        >
          <div style={{
            width: 44, height: 44,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <HandMark size={26} />
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 22, color: C.ink, letterSpacing: 0.5 }}>HISOL</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.slateLight, letterSpacing: 1.2, textTransform: "uppercase" }}>Shared Savings</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {items.map((it) => (
            <span
              key={it.id}
              onClick={() => setView(it.id)}
              style={{
                fontSize: 15, cursor: "pointer", fontWeight: 500,
                color: view === it.id ? C.ink : C.slate,
                borderBottom: view === it.id ? `2px solid ${C.teal}` : "2px solid transparent",
                paddingBottom: 4,
              }}
            >
              {it.label}
            </span>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Pill><Globe size={14} /> English</Pill>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                onClick={() => setView("dashboard")}
                style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                title="Go to My Sòls"
              >
                <div style={{
                  width: 32, height: 32, borderRadius: 999,
                  background: `linear-gradient(135deg, ${C.blue}, ${C.teal})`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontSize: 13, fontWeight: 700,
                }}>
                  {initials(user.name)}
                </div>
                <span style={{ fontSize: 14, fontWeight: 600, color: C.ink }}>{user.name.split(" ")[0]}</span>
              </div>
              <Button variant="ghost" icon={LogOut} onClick={onSignOut} style={{ padding: "9px 16px", fontSize: 13 }}>
                Sign out
              </Button>
            </div>
          ) : (
            <Button variant="primary" style={{ padding: "10px 20px" }} onClick={onOpenSignIn}>
              Sign in
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* User's actual HiSol mark (house + rising arrow + S), embedded inline so
   it renders immediately here. In your real project, swap this for a normal
   asset import instead — see the note at the bottom of this file. */
const LOGO_MARK = "data:image/png;base64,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";

function HandMark({ size = 20 }) {
  return <img src={LOGO_MARK} alt="HiSol" style={{ width: size * 1.7, height: size * 1.7, objectFit: "contain" }} />;
}

/* ---------------------------------------------------------------
   HOME
---------------------------------------------------------------- */
function Home_({ setView, demo }) {
  const math = useSolMath(demo);
  return (
    <div>
      {/* HERO */}
      <section style={{ background: C.mist, padding: "72px 32px 88px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 56, alignItems: "start" }}>
          <div>
            <Pill tone="teal" style={{ marginBottom: 28 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: C.teal, display: "inline-block" }} />
              Free forever · No subscriptions
            </Pill>
            <h1 style={{
              fontFamily: FONT_DISPLAY, fontWeight: 900, textTransform: "uppercase",
              fontSize: "clamp(44px, 6vw, 84px)", lineHeight: 0.98, letterSpacing: 0.5,
              margin: "0 0 28px",
            }}>
              <span style={{ color: C.ink }}>Community</span><br />
              <span style={{ background: `linear-gradient(90deg, ${C.blue}, ${C.teal})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Wealth</span><br />
              <span style={{ color: C.ink }}>Redefined</span>
            </h1>
            <p style={{ fontSize: 19, color: C.slate, lineHeight: 1.6, maxWidth: 520, margin: "0 0 36px" }}>
              Rotating savings rooted in the Haitian sòl. Track contributions, log every payment,
              and see exactly when each payout lands.
            </p>
            <div style={{ display: "flex", gap: 14 }}>
              <Button icon={ArrowRight} onClick={() => setView("dashboard")} style={{ padding: "16px 28px" }}>
                Start your first sòl
              </Button>
              <Button variant="ghost" onClick={() => setView("dashboard")} style={{ padding: "16px 28px" }}>
                See how it works
              </Button>
            </div>
          </div>

          {/* Live stat card */}
          <div style={{
            background: C.paper, borderRadius: 20, border: `1px solid ${C.line}`,
            padding: 28, boxShadow: "0 24px 48px -24px rgba(14,33,56,0.18)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 16, borderBottom: `1px solid ${C.lineSoft}` }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.slate, letterSpacing: 0.4 }}>{demo.name.toUpperCase()}</span>
              <span style={{ fontSize: 12, color: C.slateLight, fontWeight: 600 }}>Cycle {String(demo.currentCycle + 1).padStart(2, "0")} / {math.members}</span>
            </div>
            <div style={{ margin: "20px 0 6px", fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 46, color: C.ink }}>
              {money(math.payout)}
            </div>
            <p style={{ fontSize: 14, color: C.slate, margin: "0 0 18px" }}>
              Next payout · {math.drawer} · {fmtDate(math.nextPayoutDate)}
            </p>
            <div style={{ height: 8, borderRadius: 999, background: C.lineSoft, overflow: "hidden", marginBottom: 22 }}>
              <div style={{ width: `${math.cycleProgress}%`, height: "100%", background: `linear-gradient(90deg, ${C.blue}, ${C.teal})` }} />
            </div>
            {[
              ["Members", math.members],
              ["Contribution", `${money(demo.contribution)} / ${demo.frequency.toLowerCase()}`],
              ["Ends", fmtDate(math.ends)],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: `1px solid ${C.lineSoft}`, fontSize: 14 }}>
                <span style={{ color: C.slate }}>{k}</span>
                <span style={{ fontWeight: 700, color: C.ink }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURE STRIP */}
      <section style={{ borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
          {[
            { icon: ShieldCheck, title: "Free forever", sub: "No plans, no card" },
            { icon: Calendar, title: "Auto schedule", sub: "Every payout dated" },
            { icon: Receipt, title: "Shared ledger", sub: "Receipts for all" },
            { icon: Sparkles, title: "Reliability score", sub: "Trust, measured" },
          ].map((f, i) => (
            <div key={f.title} style={{ padding: "32px 30px", borderLeft: i === 0 ? "none" : `1px solid ${C.line}` }}>
              <f.icon size={20} color={C.teal} style={{ marginBottom: 12 }} />
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 19, textTransform: "uppercase", color: C.ink }}>{f.title}</div>
              <div style={{ fontSize: 14, color: C.slate, marginTop: 4 }}>{f.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* THE FLOW */}
      <section style={{ padding: "80px 32px", maxWidth: 1180, margin: "0 auto" }}>
        <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 44, textTransform: "uppercase", color: C.ink, margin: "0 0 48px" }}>
          The Flow
        </h2>
        {[
          ["01", "Gather your circle", "Name it, set the contribution and frequency, then add your members one by one."],
          ["02", "Set the order", "Decide who receives the pot first. The full schedule is generated instantly."],
          ["03", "Log every payment", "Record the exact amount contributed each cycle and watch the progress fill."],
        ].map(([n, t, d], i) => (
          <div key={n} style={{
            display: "grid", gridTemplateColumns: "80px 340px 1fr", gap: 32, alignItems: "start",
            padding: "28px 0", borderTop: i === 0 ? `1px solid ${C.line}` : `1px solid ${C.lineSoft}`,
          }}>
            <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 40, color: C.teal }}>{n}</span>
            <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 24, textTransform: "uppercase", color: C.ink, lineHeight: 1.1 }}>{t}</span>
            <p style={{ fontSize: 16, color: C.slate, lineHeight: 1.6, margin: 0, maxWidth: 480 }}>{d}</p>
          </div>
        ))}
      </section>

      {/* CTA BANNER */}
      <section style={{ background: `linear-gradient(120deg, ${C.blue}, ${C.teal})`, padding: "80px 32px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 48, textTransform: "uppercase", color: C.navyDeep, margin: "0 0 18px", maxWidth: 700, lineHeight: 1 }}>
            Ready to start your sòl?
          </h2>
          <p style={{ fontSize: 18, color: "rgba(8,21,39,0.75)", margin: "0 0 32px" }}>
            Every feature, every circle, free — no subscriptions, ever.
          </p>
          <Button onClick={() => setView("dashboard")} style={{ background: C.navyDeep, padding: "16px 30px" }}>
            Open my dashboard
          </Button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: "36px 32px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ fontSize: 14, color: C.slate }}>
          <b style={{ fontFamily: FONT_DISPLAY, color: C.ink, fontSize: 16 }}>HISOL</b> — Shared savings and community finance, rooted in Haitian tradition.
        </div>
        <div style={{ fontSize: 14, color: C.slateLight }}>© 2026 Hisol.</div>
      </footer>
    </div>
  );
}

/* ---------------------------------------------------------------
   SIGN IN / CREATE ACCOUNT MODAL
---------------------------------------------------------------- */
function SignInModal({ onClose, onAuth }) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const emailValid = /\S+@\S+\.\S+/.test(email);

  const submit = () => {
    setError("");
    if (mode === "signup" && name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!emailValid) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    // Simulated auth — this prototype has no backend, so any well-formed
    // email + password combination signs you in.
    setTimeout(() => {
      const displayName = mode === "signup" ? name.trim() : email.split("@")[0];
      onAuth({ name: displayName, email });
      setSubmitting(false);
    }, 400);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(14,33,56,0.55)", zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, width: 440, padding: 32 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 28, color: C.ink, margin: 0 }}>
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <X size={22} color={C.slate} style={{ cursor: "pointer" }} onClick={onClose} />
        </div>
        <p style={{ fontSize: 14, color: C.slate, marginBottom: 24 }}>
          {mode === "signin" ? "Sign in to manage your sòls." : "Free forever — no subscriptions, ever."}
        </p>

        {mode === "signup" && (
          <Field label="Full name">
            <input style={inputStyle} placeholder="Marie Joseph" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        )}

        <Field label="Email">
          <div style={{ position: "relative" }}>
            <Mail size={16} color={C.slateLight} style={{ position: "absolute", left: 14, top: 14 }} />
            <input
              style={{ ...inputStyle, paddingLeft: 40 }}
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </div>
        </Field>

        <Field label="Password">
          <div style={{ position: "relative" }}>
            <Lock size={16} color={C.slateLight} style={{ position: "absolute", left: 14, top: 14 }} />
            <input
              style={{ ...inputStyle, paddingLeft: 40 }}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </div>
        </Field>

        {error && (
          <p style={{ fontSize: 13, color: C.danger, margin: "-8px 0 16px" }}>{error}</p>
        )}

        <Button
          style={{ width: "100%", padding: 15, justifyContent: "center" }}
          onClick={submit}
          disabled={submitting}
          icon={mode === "signin" ? undefined : UserPlus}
        >
          {submitting ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </Button>

        <p style={{ textAlign: "center", fontSize: 14, color: C.slate, marginTop: 20 }}>
          {mode === "signin" ? (
            <>New to HiSol?{" "}
              <span style={{ color: C.navy, fontWeight: 700, cursor: "pointer" }} onClick={() => { setMode("signup"); setError(""); }}>
                Create an account
              </span>
            </>
          ) : (
            <>Already have an account?{" "}
              <span style={{ color: C.navy, fontWeight: 700, cursor: "pointer" }} onClick={() => { setMode("signin"); setError(""); }}>
                Sign in
              </span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   CREATE SÒL MODAL
---------------------------------------------------------------- */
function CreateSolModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [contribution, setContribution] = useState("100");
  const [frequency, setFrequency] = useState("Monthly");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [memberInput, setMemberInput] = useState("");
  const [members, setMembers] = useState([]);
  const [payFirst, setPayFirst] = useState(0);
  const [keeper, setKeeper] = useState("");

  const addMember = () => {
    const v = memberInput.trim();
    if (!v) return;
    setMembers([...members, v]);
    setMemberInput("");
  };

  const removeMember = (i) => {
    setMembers(members.filter((_, idx) => idx !== i));
    if (payFirst >= members.length - 1) setPayFirst(0);
  };

  const canCreate = name.trim().length > 0 && members.length >= 3 && Number(contribution) > 0;

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(14,33,56,0.55)", zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, width: 560, maxHeight: "88vh", overflowY: "auto", padding: 32 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 30, color: C.ink, margin: 0 }}>Create a sòl</h2>
          <X size={22} color={C.slate} style={{ cursor: "pointer" }} onClick={onClose} />
        </div>

        <Field label="Sòl name">
          <input style={inputStyle} placeholder="Sòl Lakay" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Field label="Contribution ($)">
            <input style={inputStyle} type="number" value={contribution} onChange={(e) => setContribution(e.target.value)} />
          </Field>
          <Field label="Frequency">
            <select style={inputStyle} value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option>Weekly</option>
              <option>Biweekly</option>
              <option>Monthly</option>
            </select>
          </Field>
        </div>

        <Field label="Start date">
          <input style={inputStyle} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <label style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>Members</label>
          <span style={{ fontSize: 13, color: C.slateLight }}>{members.length} / min 3</span>
        </div>
        <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
          <input
            style={inputStyle}
            placeholder="Type a name and press Add"
            value={memberInput}
            onChange={(e) => setMemberInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addMember())}
          />
          <Button onClick={addMember} style={{ padding: "0 22px" }}>Add</Button>
        </div>
        {members.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
            {members.map((m, i) => (
              <Pill key={i} tone="teal">
                {i + 1}. {m}
                <X size={13} style={{ cursor: "pointer" }} onClick={() => removeMember(i)} />
              </Pill>
            ))}
          </div>
        )}

        {members.length >= 3 && (
          <div style={{ background: C.mist, borderRadius: 12, padding: 18, marginBottom: 22 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Field label="Who gets paid first?">
                <select style={inputStyle} value={payFirst} onChange={(e) => setPayFirst(Number(e.target.value))}>
                  {members.map((m, i) => (
                    <option key={i} value={i}>{i === 0 ? `Use list order (${m})` : m}</option>
                  ))}
                </select>
              </Field>
              <Field label="Money keeper (treasurer)">
                <select style={inputStyle} value={keeper} onChange={(e) => setKeeper(e.target.value)}>
                  <option value="">No designated keeper</option>
                  {members.map((m, i) => (
                    <option key={i} value={m}>{m}</option>
                  ))}
                </select>
              </Field>
            </div>
            <p style={{ fontSize: 13, color: C.slate, margin: "12px 0 0", lineHeight: 1.5 }}>
              The money keeper is the trusted member who collects contributions and hands the pot to whoever is up that cycle.
            </p>
          </div>
        )}

        <Button
          style={{ width: "100%", padding: 16, justifyContent: "center" }}
          disabled={!canCreate}
          onClick={() => canCreate && onCreate({ name, contribution, frequency, startDate: new Date(startDate), members, payFirstIdx: payFirst, keeper })}
        >
          Create sòl
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   DASHBOARD (My Sòls)
---------------------------------------------------------------- */
function SolRow({ sol, onOpen }) {
  const math = useSolMath(sol);
  return (
    <div
      onClick={onOpen}
      style={{
        background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, padding: 24,
        display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr 1fr auto", gap: 20, alignItems: "center",
        cursor: "pointer", marginBottom: 14,
      }}
    >
      <div>
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 22, color: C.ink, textTransform: "lowercase" }}>{sol.name}</div>
        <div style={{ fontSize: 13, color: C.slate, marginTop: 2 }}>{math.members} members · {sol.frequency}</div>
      </div>
      <div>
        <div style={{ fontSize: 12, color: C.slateLight, fontWeight: 600 }}>NEXT UP</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{math.drawer}</div>
      </div>
      <div>
        <div style={{ fontSize: 12, color: C.slateLight, fontWeight: 600 }}>PAYOUT</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{money(math.payout)}</div>
      </div>
      <div>
        <div style={{ fontSize: 12, color: C.slateLight, fontWeight: 600 }}>PROGRESS</div>
        <div style={{ height: 6, borderRadius: 999, background: C.lineSoft, marginTop: 6, overflow: "hidden" }}>
          <div style={{ width: `${math.overallProgress}%`, height: "100%", background: C.teal }} />
        </div>
      </div>
      <ArrowRight size={20} color={C.slateLight} />
    </div>
  );
}

function Dashboard({ sols, setActiveId, setView, openCreate }) {
  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "56px 32px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 44 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.slateLight, letterSpacing: 1, marginBottom: 8 }}>DASHBOARD</div>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 56, textTransform: "uppercase", color: C.ink, margin: 0 }}>My Sòls</h1>
          <p style={{ fontSize: 16, color: C.slate, marginTop: 8 }}>{sols.length} circle{sols.length !== 1 ? "s" : ""} active · everything free, always.</p>
        </div>
        <Button icon={Plus} onClick={openCreate}>New sòl</Button>
      </div>

      {sols.length === 0 ? (
        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <span style={{ width: 24, height: 1, background: C.slateLight, display: "inline-block" }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: C.slateLight, letterSpacing: 1 }}>EMPTY</span>
          </div>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 40, textTransform: "uppercase", color: C.ink, margin: "0 0 14px" }}>No sòls yet</h2>
          <p style={{ fontSize: 16, color: C.slate, maxWidth: 480, lineHeight: 1.6, marginBottom: 28 }}>
            Start your first circle in under a minute. Run as many as your community needs — free, forever.
          </p>
          <Button onClick={openCreate}>Create a sòl</Button>
        </div>
      ) : (
        <div>
          {sols.map((s) => (
            <SolRow key={s.id} sol={s} onOpen={() => { setActiveId(s.id); setView("sol"); }} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   Payout ring — visualizes "the hand" moving around the circle
---------------------------------------------------------------- */
function PayoutRing({ order, currentCycle, size = 240 }) {
  const r = size / 2 - 34;
  const cx = size / 2, cy = size / 2;
  return (
    <svg width={size} height={size}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.lineSoft} strokeWidth="2" />
      {order.map((m, i) => {
        const angle = (i / order.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        const active = i === currentCycle;
        const done = i < currentCycle;
        return (
          <g key={m}>
            <circle
              cx={x} cy={y} r={active ? 26 : 22}
              fill={active ? C.gold : done ? C.tealLight : "#fff"}
              stroke={active ? C.gold : done ? C.teal : C.line}
              strokeWidth="2"
            />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="12" fontWeight="700"
              fill={active ? "#fff" : done ? "#1E6359" : C.ink} fontFamily={FONT_BODY}>
              {initials(m)}
            </text>
          </g>
        );
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={C.slateLight} fontFamily={FONT_BODY} letterSpacing="1">
        THE HAND
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="13" fontWeight="700" fill={C.ink} fontFamily={FONT_BODY}>
        {order[currentCycle]}
      </text>
    </svg>
  );
}

/* ---------------------------------------------------------------
   SÒL DETAIL
---------------------------------------------------------------- */
function SolDetail({ sol, updateSol, deleteSol, setView }) {
  const math = useSolMath(sol);
  const [tab, setTab] = useState("schedule");
  const [chatInput, setChatInput] = useState("");
  const [newMember, setNewMember] = useState("");

  const logPayment = (member) => {
    const contributions = { ...sol.contributions };
    contributions[sol.currentCycle] = { ...contributions[sol.currentCycle], [member]: true };
    const ledger = [
      ...sol.ledger,
      { member, amount: sol.contribution, cycle: sol.currentCycle + 1, date: new Date() },
    ];
    updateSol({ ...sol, contributions, ledger });
  };

  const makeNext = (idx) => {
    if (idx <= sol.currentCycle) return;
    const order = [...sol.order];
    const [chosen] = order.splice(idx, 1);
    order.splice(sol.currentCycle + 1, 0, chosen);
    updateSol({ ...sol, order });
  };

  const advanceCycle = () => {
    if (sol.currentCycle >= sol.order.length - 1) return;
    const next = sol.currentCycle + 1;
    const contributions = { ...sol.contributions };
    if (!contributions[next]) {
      contributions[next] = {};
      sol.order.forEach((m) => (contributions[next][m] = false));
    }
    updateSol({ ...sol, currentCycle: next, contributions });
  };

  const addMember = () => {
    const v = newMember.trim();
    if (!v) return;
    const order = [...sol.order, v];
    const contributions = { ...sol.contributions };
    Object.keys(contributions).forEach((c) => (contributions[c][v] = false));
    contributions[order.length - 1] = {};
    order.forEach((m) => (contributions[order.length - 1][m] = false));
    updateSol({ ...sol, order, contributions });
    setNewMember("");
  };

  const sendMessage = () => {
    const v = chatInput.trim();
    if (!v) return;
    updateSol({ ...sol, messages: [...sol.messages, { author: "You", text: v, at: new Date() }] });
    setChatInput("");
  };

  const fullyCollected = math.collected >= math.payout;
  const isLastCycle = sol.currentCycle >= sol.order.length - 1;

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "40px 32px 100px" }}>
      <div onClick={() => setView("dashboard")} style={{ display: "flex", alignItems: "center", gap: 6, color: C.slate, fontSize: 14, cursor: "pointer", marginBottom: 20 }}>
        ← All sòls
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 48, textTransform: "lowercase", color: C.ink, margin: 0 }}>{sol.name}</h1>
          <p style={{ fontSize: 15, color: C.slate, marginTop: 4 }}>
            {math.members} members · {sol.frequency} · Started {fmtDate(sol.startDate)}
          </p>
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <Pill tone="gold">🎉 {math.drawer} is getting paid</Pill>
            {sol.keeper && <Pill>Money keeper: <b>{sol.keeper}</b></Pill>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="ghost" icon={Settings}>Edit settings</Button>
          <Button variant="ghost" icon={RefreshCcw}>Reset cycle</Button>
          <Button variant="danger" icon={Trash2} onClick={() => deleteSol(sol.id)}>Delete</Button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 14 }}>
        {[
          ["Per cycle", money(math.perCycle)],
          ["Each payout", money(math.payout)],
          ["Total pool", money(math.totalPool)],
        ].map(([k, v]) => (
          <div key={k} style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.slateLight, letterSpacing: 0.5, marginBottom: 8 }}>{k.toUpperCase()}</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 30, color: C.ink }}>{v}</div>
          </div>
        ))}
        <div style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.teal})`, borderRadius: 14, padding: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.85)", letterSpacing: 0.5, marginBottom: 8 }}>ENDS</div>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 26, color: "#fff" }}>{fmtDate(math.ends)}</div>
        </div>
      </div>

      {/* Progress + ring */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 280px", gap: 14, marginBottom: 32 }}>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 10 }}>
            <b style={{ color: C.ink }}>Overall progress</b>
            <span style={{ color: C.slate }}>{sol.currentCycle} of {math.members} cycles</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: C.lineSoft, overflow: "hidden" }}>
            <div style={{ width: `${math.overallProgress}%`, height: "100%", background: C.teal }} />
          </div>
          <div style={{ fontSize: 13, color: C.slate, marginTop: 10 }}>Next: <b style={{ color: C.ink }}>{math.drawer}</b> on {fmtDate(math.nextPayoutDate)}</div>
        </div>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 10 }}>
            <b style={{ color: C.ink }}>Cycle {sol.currentCycle + 1} balance</b>
            <span style={{ color: C.slate }}>{math.cycleProgress}%</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: C.lineSoft, overflow: "hidden" }}>
            <div style={{ width: `${math.cycleProgress}%`, height: "100%", background: `linear-gradient(90deg, ${C.blue}, ${C.teal})` }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.slate, marginTop: 10 }}>
            <span>Collected <b style={{ color: C.ink }}>{money(math.collected)}</b></span>
            <span>Outstanding <b style={{ color: C.ink }}>{money(math.outstanding)}</b></span>
          </div>
          {fullyCollected && !isLastCycle && (
            <Button variant="tealSolid" onClick={advanceCycle} style={{ width: "100%", marginTop: 14, justifyContent: "center", padding: 10 }}>
              Advance to cycle {sol.currentCycle + 2}
            </Button>
          )}
        </div>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", padding: 10 }}>
          <PayoutRing order={sol.order} currentCycle={sol.currentCycle} size={220} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, background: C.mist, padding: 6, borderRadius: 999, marginBottom: 24, width: "fit-content" }}>
        {[
          ["schedule", "Payout schedule", ListOrdered],
          ["ledger", "Shared ledger", Receipt],
          ["chat", "Group chat", MessageCircle],
        ].map(([id, label, Icon]) => (
          <div
            key={id}
            onClick={() => setTab(id)}
            style={{
              display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", borderRadius: 999,
              cursor: "pointer", fontSize: 14, fontWeight: 700,
              background: tab === id ? C.navy : "transparent",
              color: tab === id ? "#fff" : C.slate,
            }}
          >
            <Icon size={15} /> {label}
          </div>
        ))}
      </div>

      {tab === "schedule" && (
        <div>
          <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 26, color: C.ink, margin: "0 0 4px" }}>The hand · payout order</h3>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 20 }}>Each cycle, everyone contributes and one person receives the pot.</p>

          <div style={{ border: `1px solid ${C.line}`, borderRadius: 14, overflow: "hidden", marginBottom: 20 }}>
            {sol.order.map((m, i) => {
              const isDrawer = i === sol.currentCycle;
              const isPast = i < sol.currentCycle;
              const date = addInterval(sol.startDate, sol.frequency, i);
              return (
                <div key={m} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "18px 22px", borderTop: i === 0 ? "none" : `1px solid ${C.lineSoft}`,
                  background: isDrawer ? C.tealLight : "#fff",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 999, background: C.mist, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: C.ink, fontSize: 14 }}>
                      {i + 1}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontWeight: 700, color: C.ink, fontSize: 16 }}>{m}</span>
                        {isDrawer && <Pill tone="dark" style={{ padding: "3px 10px", fontSize: 11 }}>DRAWER</Pill>}
                        {!isDrawer && <Pill style={{ padding: "3px 10px", fontSize: 11 }}>{isPast ? "PAID OUT" : "UNPAID"}</Pill>}
                      </div>
                      <div style={{ fontSize: 13, color: C.slate, marginTop: 2 }}>
                        Receives {money(math.payout)} · Reliability {math.reliability[m]}%
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {i > sol.currentCycle && <Button variant="ghost" onClick={() => makeNext(i)} style={{ padding: "8px 16px", fontSize: 13 }}>Make next</Button>}
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700, color: C.ink, fontSize: 14 }}>{fmtDate(date)}</div>
                      <div style={{ fontSize: 12, color: C.slateLight }}>{isDrawer ? "Upcoming" : isPast ? "Complete" : "Scheduled"}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 10, marginBottom: 36 }}>
            <input style={inputStyle} placeholder="Add a member — extends the sòl by one cycle" value={newMember} onChange={(e) => setNewMember(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addMember()} />
            <Button onClick={addMember} style={{ padding: "0 24px" }}>Add member</Button>
          </div>

          <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 24, color: C.ink, margin: "0 0 4px" }}>Contributions for cycle {sol.currentCycle + 1}</h3>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 18 }}>Log each payment as it comes in — send a reminder to anyone still unpaid.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {sol.order.map((m) => {
              const paid = sol.contributions[sol.currentCycle]?.[m];
              return (
                <div key={m} style={{ border: `1px solid ${C.line}`, borderRadius: 14, padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontWeight: 700, color: C.ink, fontSize: 16 }}>{m}</span>
                      {m === sol.order[sol.currentCycle] && <Pill tone="dark" style={{ padding: "3px 10px", fontSize: 11 }}>DRAWER</Pill>}
                      {paid && <Pill tone="teal" style={{ padding: "3px 10px", fontSize: 11 }}><Check size={11} />PAID</Pill>}
                      {!paid && !(m === sol.order[sol.currentCycle]) && <Pill style={{ padding: "3px 10px", fontSize: 11 }}>UNPAID</Pill>}
                    </div>
                    <div style={{ fontSize: 13, color: C.slate, marginTop: 4 }}>{paid ? "Paid in full" : `Owes ${money(sol.contribution)}`}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button variant="ghost" style={{ padding: "8px 16px", fontSize: 13 }} disabled={paid}>Remind</Button>
                    <Button variant={paid ? "subtle" : "primary"} style={{ padding: "8px 16px", fontSize: 13 }} disabled={paid} onClick={() => logPayment(m)}>
                      {paid ? "Logged" : "Log payment"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "ledger" && (
        <div>
          <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 26, color: C.ink, margin: "0 0 4px" }}>Shared ledger</h3>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 20 }}>Every logged contribution, visible to the whole circle.</p>
          {sol.ledger.length === 0 ? (
            <div style={{ border: `1px dashed ${C.line}`, borderRadius: 14, padding: 60, textAlign: "center", color: C.slate }}>
              No payments logged yet.
            </div>
          ) : (
            <div style={{ border: `1px solid ${C.line}`, borderRadius: 14, overflow: "hidden" }}>
              {[...sol.ledger].reverse().map((entry, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "16px 22px", borderTop: i === 0 ? "none" : `1px solid ${C.lineSoft}` }}>
                  <div>
                    <span style={{ fontWeight: 700, color: C.ink }}>{entry.member}</span>
                    <span style={{ color: C.slate, fontSize: 14 }}> · Cycle {entry.cycle} · {fmtDate(entry.date)}</span>
                  </div>
                  <span style={{ fontWeight: 700, color: C.teal }}>+{money(entry.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "chat" && (
        <div>
          <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 26, color: C.ink, margin: "0 0 4px" }}>Group chat</h3>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 20 }}>Coordinate meetings and votes with the circle. Stored on this device.</p>
          <div style={{ border: `1px solid ${C.line}`, borderRadius: 14, height: 320, display: "flex", flexDirection: "column" }}>
            <div style={{ flex: 1, padding: 20, overflowY: "auto" }}>
              {sol.messages.length === 0 ? (
                <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: C.slate }}>Start the conversation.</div>
              ) : (
                sol.messages.map((m, i) => (
                  <div key={i} style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12, color: C.slateLight, marginBottom: 3 }}>{m.author} · {m.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                    <div style={{ background: C.mist, display: "inline-block", padding: "10px 14px", borderRadius: 12, fontSize: 14, color: C.ink }}>{m.text}</div>
                  </div>
                ))
              )}
            </div>
            <div style={{ display: "flex", gap: 10, padding: 14, borderTop: `1px solid ${C.line}` }}>
              <input style={{ ...inputStyle, marginBottom: 0 }} placeholder="Write a message..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMessage()} />
              <Button icon={Send} onClick={sendMessage}>Send</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   PEOPLE
---------------------------------------------------------------- */
function People({ user, onOpenSignIn }) {
  const [q, setQ] = useState("");
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "56px 32px 100px" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.slateLight, letterSpacing: 1, marginBottom: 8 }}>COMMUNITY</div>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 48, color: C.ink, margin: 0 }}>Find people</h1>
      <p style={{ fontSize: 16, color: C.slate, marginTop: 8, marginBottom: 28 }}>Search for other Hisol accounts, follow them, and add them straight into your sòls.</p>

      {user ? (
        <div style={{ background: C.tealLight, border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <Check size={18} color={C.teal} />
          <span style={{ color: "#1E6359", fontSize: 15 }}>Signed in as <b>{user.name}</b> — you can follow people and add them to your sòls.</span>
        </div>
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <UserSearch size={18} color={C.slate} />
            <span style={{ color: C.slate, fontSize: 15 }}>Sign in to follow people. Guests can browse but not follow.</span>
          </div>
          <Button style={{ padding: "9px 18px", fontSize: 13 }} onClick={onOpenSignIn}>Sign in</Button>
        </div>
      )}

      <input style={{ ...inputStyle, marginBottom: 24 }} placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />

      <div style={{ fontSize: 13, fontWeight: 800, color: C.ink, letterSpacing: 0.5, marginBottom: 12 }}>ALL ACCOUNTS</div>
      <div style={{ border: `1px dashed ${C.line}`, borderRadius: 14, padding: 60, textAlign: "center", color: C.slate }}>
        No accounts found.
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   CONTACT
---------------------------------------------------------------- */
function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "64px 32px 100px", display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: 60 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.slateLight, letterSpacing: 1, marginBottom: 8 }}>CONTACT</div>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 46, color: C.ink, margin: "0 0 20px" }}>Let's talk sòl.</h1>
        <p style={{ fontSize: 16, color: C.slate, lineHeight: 1.6, marginBottom: 32 }}>
          Whether you're running a sòl with three friends or thirty cousins, we want to help
          you do it well. Send a note and we'll reply within a day or two.
        </p>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 14, color: C.slate }}>Email</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.navy }}>hello@sol.app</div>
        </div>
        <div>
          <div style={{ fontSize: 14, color: C.slate }}>Based in</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>Brooklyn · Port-au-Prince · Miami</div>
        </div>
      </div>
      <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 20, padding: 32, boxShadow: "0 24px 48px -24px rgba(14,33,56,0.14)" }}>
        {sent ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Check size={32} color={C.teal} />
            <p style={{ fontSize: 16, color: C.ink, marginTop: 12, fontWeight: 700 }}>Message sent.</p>
            <p style={{ fontSize: 14, color: C.slate }}>We'll get back to you within a day or two.</p>
          </div>
        ) : (
          <>
            <Field label="Name"><input style={inputStyle} /></Field>
            <Field label="Email"><input style={inputStyle} type="email" /></Field>
            <Field label="Message"><textarea style={{ ...inputStyle, minHeight: 120, resize: "vertical" }} /></Field>
            <Button style={{ width: "100%", justifyContent: "center", padding: 15 }} onClick={() => setSent(true)}>Send message</Button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   ROOT APP
---------------------------------------------------------------- */
export default function HisolApp() {
  useFonts();
  const [view, setView] = useState("home");
  const [showCreate, setShowCreate] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [user, setUser] = useState(null);
  const [activeId, setActiveId] = useState(null);

  const demoSol = useMemo(
    () =>
      makeSol({
        name: "Sòl Lakay",
        contribution: 250,
        frequency: "Monthly",
        startDate: new Date(2026, 2, 24),
        members: ["Marie", "Jean", "Nadège", "Wilner", "Chantal", "Rosemène", "Fabrice", "Bertrand", "Guerline", "Dieuseul"],
        payFirstIdx: 0,
        keeper: null,
      }),
    []
  );
  demoSol.currentCycle = 2;

  const [sols, setSols] = useState([]);

  const updateSol = (updated) => setSols((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  const deleteSol = (id) => { setSols((prev) => prev.filter((s) => s.id !== id)); setView("dashboard"); };

  const handleCreate = (payload) => {
    const sol = makeSol(payload);
    setSols((prev) => [...prev, sol]);
    setShowCreate(false);
    setActiveId(sol.id);
    setView("sol");
  };

  const handleAuth = (authedUser) => {
    setUser(authedUser);
    setShowSignIn(false);
  };
  const handleSignOut = () => setUser(null);

  const activeSol = sols.find((s) => s.id === activeId);

  return (
    <div style={{ fontFamily: FONT_BODY, background: C.mist, minHeight: "100%", color: C.ink }}>
      <NavBar
        view={view}
        setView={setView}
        user={user}
        onOpenSignIn={() => setShowSignIn(true)}
        onSignOut={handleSignOut}
      />
      {view === "home" && <Home_ setView={setView} demo={demoSol} />}
      {view === "dashboard" && (
        <Dashboard sols={sols} setActiveId={setActiveId} setView={setView} openCreate={() => setShowCreate(true)} />
      )}
      {view === "sol" && activeSol && (
        <SolDetail sol={activeSol} updateSol={updateSol} deleteSol={deleteSol} setView={setView} />
      )}
      {view === "sol" && !activeSol && (
        <div style={{ padding: 80, textAlign: "center", color: C.slate }}>Sòl not found.</div>
      )}
      {view === "people" && <People user={user} onOpenSignIn={() => setShowSignIn(true)} />}
      {view === "contact" && <Contact />}
      {showCreate && <CreateSolModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {showSignIn && <SignInModal onClose={() => setShowSignIn(false)} onAuth={handleAuth} />}
    </div>
  );
}

/* ---------------------------------------------------------------
   NOTE for your real Lovable / VS Code project:
   The logo above is embedded as a base64 data URI purely so it
   renders instantly in this preview. In your actual codebase, drop
   `hisol-mark.png` (shipped alongside this file) into your assets
   folder and swap the LOGO_MARK constant near the top for a normal
   image import from that file instead, so your build tool can
   optimize it and your bundle size stays sane.
---------------------------------------------------------------- */
