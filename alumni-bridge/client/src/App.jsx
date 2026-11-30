import { useEffect, useMemo, useState } from "react";
import { Routes, Route, Navigate, NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, GraduationCap, Users, WalletCards, FolderKanban, BriefcaseBusiness,
  Handshake, CalendarDays, ClipboardCheck, ChartNoAxesCombined, Bell, Search, Settings,
  LogOut, Menu, X, ArrowUpRight, Plus, Clock3, CheckCircle2, CircleDollarSign,
  BookOpen, ChevronRight, Sparkles, ShieldCheck, MapPin, CalendarCheck,
  MessageSquareText, FileText, CircleHelp, UserRoundCheck, HeartHandshake, TrendingUp, AlertCircle
} from "lucide-react";
import { api, rupees } from "./api";
import { askBridgeAssistant, recommendMatches, trackEvent } from "./firebase";
import Login from "./pages/Login";

const navGroups = [
  { label: "WORKSPACE", items: [
    ["Overview", "/", LayoutDashboard],
    ["Student support", "/assistance", WalletCards],
    ["Project funding", "/projects", FolderKanban],
    ["Internships", "/internships", BriefcaseBusiness],
    ["Mentorship", "/mentorship", Handshake],
  ]},
  { label: "COMMUNITY", items: [
    ["Alumni directory", "/directory", Users],
    ["Events & visits", "/events", CalendarDays],
    ["External evaluation", "/evaluators", ClipboardCheck],
  ]},
  { label: "INSIGHTS", items: [
    ["Impact & reports", "/impact", ChartNoAxesCombined],
    ["Administration", "/administration", Settings],
  ]},
];

const initialsOf = (name = "AB") => name.split(" ").filter(Boolean).map((x) => x[0]).join("").slice(0, 2).toUpperCase() || "AB";
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const statusTone = (s = "") => {
  const u = String(s).toUpperCase();
  if (["VERIFIED", "PUBLISHED", "APPROVED", "FULLY_FUNDED", "CONFIRMED", "ACCEPTED", "COMPLETED", "SUCCEEDED"].includes(u)) return "success";
  if (["REJECTED", "DECLINED", "CANCELLED", "FAILED"].includes(u)) return "danger";
  if (["SUBMITTED", "PENDING", "OPEN", "PARTIALLY_FUNDED", "UNDER_REVIEW", "NEEDS_INFORMATION"].includes(u)) return "warning";
  return "info";
};
const prettyStatus = (s = "") => String(s).replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

function Avatar({ initials, color = "blue", small = false }) { return <span className={`avatar ${color} ${small ? "small" : ""}`}>{initials}</span>; }
function Badge({ children, tone = "neutral" }) { return <span className={`badge ${tone}`}><i /> {children}</span>; }
function Button({ children, variant = "secondary", onClick, icon: Icon, size = "", type = "button", disabled = false }) {
  return <button type={type} className={`btn ${variant} ${size}`} onClick={onClick} disabled={disabled}>{Icon && <Icon size={15} />}{children}</button>;
}
function Progress({ value }) { return <div className="progress"><span style={{ width: `${Math.max(0, Math.min(100, value || 0))}%` }} /></div>; }
function PageTitle({ eyebrow, title, desc, action }) {
  return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>;
}
function Metric({ label, value, change, icon: Icon, tone = "blue", sub }) {
  return (
    <div className="metric-card">
      <div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-foot"><span className="trend"><ArrowUpRight size={13} />{change}</span><span>{sub}</span></div>
    </div>
  );
}

async function runContributionCheckout({ targetType, targetId, amountRupees, onDone, onError }) {
  try {
    const amountMinor = Math.round(Number(amountRupees) * 100);
    const o = await api("/contributions/order", { method: "POST", body: { targetType, targetId, amountMinor } });
    if (o.sandbox || !window.Razorpay) {
      await api("/contributions/sandbox-confirm", { method: "POST", body: { orderId: o.orderId } });
      onDone("Contribution recorded in sandbox mode.");
      return;
    }
    const rz = new window.Razorpay({
      key: o.key,
      order_id: o.orderId,
      amount: o.amount,
      name: "Alumni Bridge",
      description: `Support ${targetType}`,
      handler: () => onDone("Payment submitted. Status updates once verified."),
    });
    rz.open();
  } catch (e) {
    onError(e.message);
  }
}

function Dashboard({ user }) {
  const nav = useNavigate();
  const alumni = user.role === "alumni";
  const student = user.role === "student";
  const { data: ov = {} } = useQuery({ queryKey: ["overview"], queryFn: () => api("/overview") });
  const { data: projects = [] } = useQuery({ queryKey: ["projects", "published"], queryFn: () => api("/projects") });

  const quickItems = student
    ? [["Request fee support", WalletCards, "/assistance"], ["Submit a project", FolderKanban, "/projects"], ["Find an internship", BriefcaseBusiness, "/internships"], ["Meet a mentor", Handshake, "/mentorship"]]
    : alumni
      ? [["Support a student", HeartHandshake, "/assistance"], ["Fund a project", FolderKanban, "/projects"], ["Post an internship", BriefcaseBusiness, "/internships"], ["Volunteer at an event", CalendarDays, "/events"]]
      : [["Review applications", ClipboardCheck, "/administration"], ["Verify users", UserRoundCheck, "/administration"], ["Schedule evaluation", CalendarCheck, "/evaluators"], ["Publish an event", CalendarDays, "/events"]];

  const totalPending = (ov.assistanceQueue || 0) + (ov.pendingUsers || 0) + (ov.pendingProjects || 0) + (ov.pendingInternships || 0);

  return (
    <>
      <PageTitle
        eyebrow="YOUR CAMPUS NETWORK"
        title={`Welcome, ${user.name?.split(" ")[0] || "there"}`}
        desc="Live workspace connected to your Alumni Bridge database."
        action={<Button icon={ArrowUpRight} onClick={() => nav("/impact")}>View impact</Button>}
      />
      <div className="welcome-banner">
        <div className="welcome-copy">
          <div className="banner-kicker"><Sparkles size={14} /> ALUMNI BRIDGE COMMUNITY</div>
          <h2>{student ? "Your next opportunity starts with a connection." : alumni ? "Your experience can change a student's journey." : "A stronger campus community, built together."}</h2>
          <p>{student ? "Explore funding, internships and mentors from your college network." : alumni ? "Discover verified student needs, promising projects and ways to give back." : "Review requests, verify real-time users and coordinate campus initiatives."}</p>
          <div className="banner-actions">
            <Button variant="white" onClick={() => nav(student ? "/assistance" : alumni ? "/projects" : "/administration")}>
              {student ? "Explore support" : alumni ? "Explore projects" : "Open review centre"} <ArrowUpRight size={15} />
            </Button>
            <span className="banner-note"><ShieldCheck size={14} /> {user.verificationStatus === "verified" ? "Verified account" : `Verification: ${user.verificationStatus}`}</span>
          </div>
        </div>
        <div className="banner-art">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="art-center"><GraduationCap size={42} /></div>
          <span className="float-chip chip-one"><HeartHandshake size={16} /> Give back</span>
          <span className="float-chip chip-two"><BookOpen size={16} /> Grow together</span>
          <span className="float-chip chip-three"><TrendingUp size={16} /> Make impact</span>
        </div>
      </div>

      <div className="section-heading"><div><h2>Community at a glance</h2><p>Live counts from MongoDB</p></div></div>
      <div className="metric-grid">
        <Metric label="Verified alumni" value={ov.verifiedAlumni ?? 0} change={`${ov.verifiedUsers ?? 0} verified users`} sub="in database" icon={Users} />
        <Metric label="Support raised" value={rupees(ov.raisedMinor || 0)} change={`${ov.contributionCount ?? 0} contributions`} sub="verified payments" icon={WalletCards} tone="green" />
        <Metric label="Active opportunities" value={(ov.publishedInternships || 0) + (ov.publishedProjects || 0)} change={`${ov.publishedProjects || 0} projects`} sub={`${ov.publishedInternships || 0} internships`} icon={BriefcaseBusiness} tone="violet" />
        <Metric label="Mentorship requests" value={ov.mentorshipsTotal ?? 0} change={`${ov.publishedEvents ?? 0} events`} sub="live activity" icon={Handshake} tone="amber" />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head"><div><h3>Quick actions</h3><p>Move your community forward</p></div></div>
          <div className="quick-actions">
            {quickItems.map(([label, Icon, path]) => (
              <Link to={path} className="quick-action" key={label}>
                <span><Icon size={17} /></span>{label}<ChevronRight size={15} />
              </Link>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><div><h3>Needs attention</h3><p>Live queue counts</p></div><Badge tone={totalPending ? "warning" : "success"}>{totalPending} pending</Badge></div>
          <div className="attention-list">
            <div><span className="attention-icon orange"><FileText size={16} /></span><div><b>Fee assistance queue</b><small>Requests awaiting institutional review</small></div><span className="attention-count">{ov.assistanceQueue ?? 0}</span></div>
            <div><span className="attention-icon purple"><UserRoundCheck size={16} /></span><div><b>User verifications</b><small>Registered accounts awaiting approval</small></div><span className="attention-count">{ov.pendingUsers ?? 0}</span></div>
            <div><span className="attention-icon green"><ClipboardCheck size={16} /></span><div><b>Open evaluation panels</b><small>Upcoming project review slots</small></div><span className="attention-count">{ov.evaluationsOpen ?? 0}</span></div>
          </div>
        </section>

        <section className="panel span-two" style={{ gridColumn: "1 / -1" }}>
          <div className="panel-head"><div><h3>Published student initiatives</h3><p>Institution-approved projects seeking support</p></div><Link className="text-link" to="/projects">View all projects <ArrowUpRight size={14} /></Link></div>
          {projects.length ? (
            <div className="featured-projects">
              {projects.slice(0, 4).map((p, i) => {
                const pct = p.budgetMinor ? Math.round(((p.fundedMinor || 0) / p.budgetMinor) * 100) : 0;
                return (
                  <div className="featured-project" key={p._id}>
                    <div className={`project-symbol p${i % 3}`}>✦</div>
                    <div className="project-info">
                      <div className="project-meta">{p.category || "Innovation"} <span>·</span> {p.teamLabel || p.teamLeadId?.name || "Student team"}</div>
                      <b>{p.title}</b>
                      <small>{p.abstract?.slice(0, 72)}...</small>
                      <Progress value={pct} />
                      <div className="funding-line"><b>{rupees(p.fundedMinor || 0)}</b><span>of {rupees(p.budgetMinor)}</span><strong>{pct}%</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="muted">No published projects yet. Students can submit proposals in Project funding and faculty/admins can publish them in Administration.</p>
          )}
        </section>
      </div>
    </>
  );
}

function AssistancePage({ user }) {
  const qc = useQueryClient();
  const student = user.role === "student";
  const [filter, setFilter] = useState("All");
  const [need, setNeed] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [contribRupees, setContribRupees] = useState("500");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["assistance", user.role],
    queryFn: () => api(student ? "/assistance/mine" : "/assistance/published"),
  });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    if (!amount || Number(amount) <= 0) return setErr("Enter a valid amount in ₹.");
    try {
      await api("/assistance", {
        method: "POST",
        body: { need: need.trim() || "Fee assistance", reason: reason.trim(), requestedAmountMinor: Math.round(Number(amount) * 100), documentRefs: [] },
      });
      setMsg("Request submitted to MongoDB for institutional review.");
      setNeed(""); setAmount(""); setReason("");
      qc.invalidateQueries({ queryKey: ["assistance"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const support = (id) => {
    setMsg(""); setErr("");
    runContributionCheckout({
      targetType: "assistance",
      targetId: id,
      amountRupees: Number(contribRupees) || 500,
      onDone: (m) => {
        setMsg(m);
        qc.invalidateQueries({ queryKey: ["assistance"] });
        qc.invalidateQueries({ queryKey: ["overview"] });
      },
      onError: setErr,
    });
  };

  const filtered = items.filter((r) => filter === "All" || r.status === filter);

  return (
    <>
      <PageTitle
        eyebrow="STUDENT SUCCESS FUND"
        title={student ? "Fee assistance" : "Student support"}
        desc={student ? "Submit and track your confidential financial assistance requests." : "Support institution-verified student requests."}
      />
      {student && (
        <div className="notice">
          <ShieldCheck size={18} />
          <div>
            <b>Your information stays confidential</b>
            <p>Only authorized faculty and admin reviewers can view your identity and full request details.</p>
          </div>
        </div>
      )}
      {student && (
        <form className="panel form-panel" onSubmit={submit}>
          <div className="panel-head"><div><h3>New assistance request</h3><p>Stored in MongoDB and routed to faculty/admin review.</p></div><Badge tone="info">Confidential</Badge></div>
          <div className="form-grid">
            <label>Category / Need<input placeholder="e.g. Semester tuition fee" value={need} onChange={(e) => setNeed(e.target.value)} /></label>
            <label>Amount requested (₹)<input type="number" min="1" placeholder="e.g. 25000" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
            <label className="full">Reason for assistance (min 20 chars)<textarea rows="3" placeholder="Explain the fee requirement and circumstances..." value={reason} onChange={(e) => setReason(e.target.value)} required /></label>
          </div>
          <div className="form-foot">
            <span>{user.verificationStatus !== "verified" ? "Note: Your account must be verified by an admin before submitting." : "Reviewed before any public listing."}</span>
            <Button type="submit" variant="primary" icon={Plus}>Submit request</Button>
          </div>
          {msg && <p className="inline-message">{msg}</p>}
          {err && <p className="err">{err}</p>}
        </form>
      )}
      {!student && (
        <div className="search-row">
          <label className="inline-input">Contribution amount (₹): <input type="number" min="100" step="100" value={contribRupees} onChange={(e) => setContribRupees(e.target.value)} /></label>
        </div>
      )}
      {!student && msg && <div className="notice"><CheckCircle2 size={17} />{msg}</div>}
      {!student && err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <div className="section-heading">
        <div><h2>{student ? "Your request history" : "Verified requests seeking support"}</h2><p>{isLoading ? "Loading..." : `${filtered.length} record(s)`}</p></div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="All">All statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under review</option>
          <option value="PUBLISHED">Published</option>
          <option value="PARTIALLY_FUNDED">Partially funded</option>
          <option value="FULLY_FUNDED">Fully funded</option>
        </select>
      </div>

      <div className="request-list">
        {filtered.map((r) => {
          const pct = r.requestedAmountMinor ? Math.round(((r.fundedMinor || 0) / r.requestedAmountMinor) * 100) : 0;
          return (
            <div className="panel request-card" key={r._id}>
              <div className="request-person">
                <Avatar initials={initialsOf(student ? user.name : "ST")} color="lavender" />
                <div>
                  <b>{r.need || "Fee assistance"}</b>
                  <small>{r.reason}</small>
                  <span className="request-id">Submitted {fmtDate(r.createdAt)}{r.reviewNote ? ` · Note: ${r.reviewNote}` : ""}</span>
                </div>
              </div>
              <div className="request-funding">
                <div className="funding-top">
                  <b>{rupees(r.fundedMinor || 0)}</b>
                  <span>of {rupees(r.requestedAmountMinor)}</span>
                  <Badge tone={statusTone(r.status)}>{prettyStatus(r.status)}</Badge>
                </div>
                <Progress value={pct} />
                <small>{pct}% supported · Allocation: {prettyStatus(r.allocationStatus || "NOT_STARTED")}</small>
              </div>
              {user.role === "alumni" && r.status !== "FULLY_FUNDED" && (
                <Button variant="primary" onClick={() => support(r._id)}>Contribute ₹{contribRupees || 500} <ArrowUpRight size={14} /></Button>
              )}
            </div>
          );
        })}
        {!isLoading && !filtered.length && <div className="panel"><p className="muted">No fee assistance requests found for this view yet.</p></div>}
      </div>
    </>
  );
}

function ProjectsPage({ user }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("All");
  const [f, setF] = useState({ title: "", category: "Sustainability", teamLabel: "", budget: "", abstract: "", milestones: "Prototype design, Testing & validation" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: published = [], isLoading } = useQuery({ queryKey: ["projects", "published"], queryFn: () => api("/projects") });
  const { data: mine = [] } = useQuery({ queryKey: ["projects", "mine"], queryFn: () => api("/projects/mine"), enabled: user.role === "student" });

  const createProject = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      const milestones = f.milestones.split(",").map((m) => m.trim()).filter(Boolean).map((title) => ({ title }));
      await api("/projects", {
        method: "POST",
        body: {
          title: f.title,
          category: f.category,
          teamLabel: f.teamLabel || user.name,
          abstract: f.abstract,
          budgetMinor: Math.round(Number(f.budget) * 100),
          milestones,
        },
      });
      setMsg("Project submitted for faculty/admin approval.");
      setShowForm(false);
      setF({ title: "", category: "Sustainability", teamLabel: "", budget: "", abstract: "", milestones: "Prototype design, Testing & validation" });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const sponsor = (id) => {
    setMsg(""); setErr("");
    runContributionCheckout({
      targetType: "project",
      targetId: id,
      amountRupees: 1000,
      onDone: (m) => {
        setMsg(m);
        qc.invalidateQueries({ queryKey: ["projects"] });
        qc.invalidateQueries({ queryKey: ["overview"] });
      },
      onError: setErr,
    });
  };

  const list = published.filter((p) => category === "All" || (p.category || "Innovation") === category);
  const categories = ["All", ...new Set(published.map((p) => p.category || "Innovation"))];
  const totalBudget = published.reduce((s, p) => s + (p.budgetMinor || 0), 0);
  const totalRaised = published.reduce((s, p) => s + (p.fundedMinor || 0), 0);

  return (
    <>
      <PageTitle
        eyebrow="INNOVATION FUND"
        title="Student project sponsorship"
        desc="Back student teams from proposal to milestone completion."
        action={user.role === "student" && <Button variant="primary" icon={Plus} onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "Submit a project"}</Button>}
      />
      {showForm && (
        <form className="panel form-panel" onSubmit={createProject}>
          <div className="panel-head"><div><h3>New project proposal</h3><p>Submitted proposals appear after faculty/admin approval.</p></div></div>
          <div className="form-grid">
            <label>Project title<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
            <label>Category<input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></label>
            <label>Team name<input placeholder="e.g. AgriTech Lab · 4 students" value={f.teamLabel} onChange={(e) => setF({ ...f, teamLabel: e.target.value })} /></label>
            <label>Target budget (₹)<input type="number" min="100" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} required /></label>
            <label className="full">Abstract (min 20 chars)<textarea rows="3" value={f.abstract} onChange={(e) => setF({ ...f, abstract: e.target.value })} required /></label>
            <label className="full">Milestones (comma-separated)<input value={f.milestones} onChange={(e) => setF({ ...f, milestones: e.target.value })} required /></label>
          </div>
          <div className="form-foot"><span /> <Button type="submit" variant="primary" icon={Plus}>Submit proposal</Button></div>
        </form>
      )}
      {msg && <div className="notice"><Sparkles size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <div className="project-stats">
        <div><span>Published projects</span><b>{published.length}</b></div>
        <div><span>Total target</span><b>{rupees(totalBudget)}</b></div>
        <div><span>Funding raised</span><b>{rupees(totalRaised)}</b></div>
        <div><span>Your submissions</span><b>{user.role === "student" ? mine.length : "—"}</b></div>
      </div>

      <div className="section-heading">
        <div><h2>Published projects</h2><p>{isLoading ? "Loading..." : "Live projects from MongoDB"}</p></div>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      </div>

      <div className="project-grid">
        {list.map((p, i) => {
          const pct = p.budgetMinor ? Math.round(((p.fundedMinor || 0) / p.budgetMinor) * 100) : 0;
          return (
            <div className="panel project-card" key={p._id}>
              <div className="project-card-top"><span className={`project-symbol p${i % 3}`}>✦</span><Badge tone="success">{prettyStatus(p.approvalStatus)}</Badge></div>
              <div className="project-meta">{p.category || "Innovation"} · {p.teamLabel || p.teamLeadId?.name || "Student team"}</div>
              <h3>{p.title}</h3>
              <p className="muted">{p.abstract}</p>
              <div className="milestone"><span>Milestones ({p.milestones?.filter((m) => m.done).length || 0}/{p.milestones?.length || 0})</span><b>{p.milestones?.map((m) => `${m.done ? "✓" : "○"} ${m.title}`).join(" · ")}</b></div>
              <Progress value={pct} />
              <div className="funding-line"><b>{rupees(p.fundedMinor || 0)}</b><span>raised of {rupees(p.budgetMinor)}</span><strong>{pct}%</strong></div>
              <div className="project-card-foot">
                <span><Clock3 size={14} />{fmtDate(p.createdAt)}</span>
                {user.role === "alumni" && <Button variant="primary" onClick={() => sponsor(p._id)}>Sponsor ₹1,000 <ArrowUpRight size={14} /></Button>}
              </div>
            </div>
          );
        })}
      </div>
      {!isLoading && !list.length && <div className="panel"><p className="muted">No published projects yet.</p></div>}

      {user.role === "student" && mine.length > 0 && (
        <>
          <div className="section-heading"><div><h2>Your submitted proposals</h2><p>Track approval status</p></div></div>
          <div className="request-list">
            {mine.map((p) => (
              <div className="panel request-card" key={p._id}>
                <div className="request-person"><div><b>{p.title}</b><small>{p.abstract}</small></div></div>
                <Badge tone={statusTone(p.approvalStatus)}>{prettyStatus(p.approvalStatus)}</Badge>
                <b>{rupees(p.budgetMinor)}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function AiMatchBox({ mode, user, items, placeholder, onSelect }) {
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  const run = async (e) => {
    e.preventDefault();
    if (!items.length) return setErr(`No ${mode === "mentors" ? "verified mentors" : "published internships"} in database yet to match against.`);
    setBusy(true); setErr("");
    try {
      const res = await recommendMatches({ mode, user, items, goal });
      setResult(res);
      trackEvent("ai_match", { mode });
    } catch (error) {
      setErr(error.message || "AI matching failed. Check Firebase AI Logic configuration.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel ai-match-box">
      <div className="panel-head">
        <div>
          <h3><Sparkles size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />AI {mode === "mentors" ? "Mentor" : "Internship"} Recommendation</h3>
          <p>Powered by Firebase AI Logic (Gemini) using live MongoDB records.</p>
        </div>
        <Badge tone="info">Gemini AI</Badge>
      </div>
      <form className="ai-match-row" onSubmit={run}>
        <input placeholder={placeholder} value={goal} onChange={(e) => setGoal(e.target.value)} />
        <Button type="submit" variant="primary" icon={Sparkles} disabled={busy}>{busy ? "Matching..." : "Find best matches"}</Button>
      </form>
      {err && <p className="err" style={{ marginTop: 8 }}>{err}</p>}
      {result && (
        <div style={{ marginTop: 10 }}>
          {result.summary && <p className="muted" style={{ color: "#2d4764", fontSize: 11 }}>{result.summary}</p>}
          {result.matches?.length > 0 && (
            <div className="ai-match-list">
              {result.matches.map((m) => (
                <div className="ai-match-item" key={m.id || m.title}>
                  <b>{m.title}</b>
                  <p>{m.fit}</p>
                  {m.tip && <small>Tip: {m.tip}</small>}
                  {onSelect && m.id && <Button size="small" onClick={() => onSelect(m)}>Select</Button>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InternshipsPage({ user }) {
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ title: "", company: user.profile?.employer || "", location: "", mode: "Hybrid", stipend: "₹10,000 / month", skills: "React, Node.js", deadline: "", description: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: items = [], isLoading } = useQuery({ queryKey: ["internships", "published"], queryFn: () => api("/internships") });
  const canPost = ["alumni", "faculty", "admin"].includes(user.role);

  const create = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      await api("/internships", {
        method: "POST",
        body: {
          ...f,
          skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
        },
      });
      setMsg(user.role === "alumni" ? "Internship submitted for admin/faculty publishing." : "Internship published.");
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["internships"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const apply = async (id, title) => {
    setMsg(""); setErr("");
    try {
      await api(`/internships/${id}/applications`, { method: "POST", body: {} });
      setMsg(`Application submitted for ${title}.`);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const filtered = items.filter((i) => `${i.title} ${i.company} ${i.location} ${(i.skills || []).join(" ")}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <PageTitle
        eyebrow="CAREER LAUNCHPAD"
        title="Internships & industry opportunities"
        desc="Opportunities posted by alumni and partner teams."
        action={canPost && <Button variant="primary" icon={Plus} onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "Post an opportunity"}</Button>}
      />
      {showForm && (
        <form className="panel form-panel" onSubmit={create}>
          <div className="panel-head"><div><h3>Post an internship</h3><p>Saved in MongoDB.</p></div></div>
          <div className="form-grid">
            <label>Role title<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
            <label>Company<input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} required /></label>
            <label>Location<input placeholder="e.g. Bengaluru / Remote" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} required /></label>
            <label>Stipend<input value={f.stipend} onChange={(e) => setF({ ...f, stipend: e.target.value })} /></label>
            <label>Skills (comma-separated)<input value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></label>
            <label>Deadline<input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} required /></label>
            <label className="full">Description<textarea rows="3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required /></label>
          </div>
          <div className="form-foot"><span /><Button type="submit" variant="primary" icon={Plus}>Submit internship</Button></div>
        </form>
      )}
      {msg && <div className="notice"><CheckCircle2 size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <AiMatchBox
        mode="internships"
        user={user}
        items={items}
        placeholder="Describe target role, skills, or location (e.g. React remote frontend)..."
        onSelect={(m) => setQuery(m.title.split(" ")[0] || "")}
      />

      <div className="search-row"><div className="search-box"><Search size={17} /><input placeholder="Search roles, companies or skills..." value={query} onChange={(e) => setQuery(e.target.value)} /></div></div>

      <div className="internship-list">
        {filtered.map((i) => (
          <div className="panel internship-card" key={i._id}>
            <div className="company-mark">{initialsOf(i.company || i.publisherId?.name || "CO")}</div>
            <div className="internship-main">
              <div className="internship-top">
                <div><Badge tone="info">{i.mode || "Open"}</Badge><h3>{i.title}</h3><p>{i.company || i.publisherId?.name} · {i.location}</p></div>
                <b className="stipend">{i.stipend || "Stipend discussed"}</b>
              </div>
              <p className="muted" style={{ marginTop: 8 }}>{i.description}</p>
              <div className="skill-tags">{(i.skills || []).map((s) => <span key={s}>{s}</span>)}</div>
              <div className="internship-bottom">
                <span><Clock3 size={14} /> Apply by {fmtDate(i.deadline)}</span>
                {user.role === "student" && <Button variant="primary" onClick={() => apply(i._id, i.title)}>Apply now <ArrowUpRight size={14} /></Button>}
              </div>
            </div>
          </div>
        ))}
        {!isLoading && !filtered.length && <div className="panel"><p className="muted">No published internships yet.</p></div>}
      </div>
    </>
  );
}

function DirectoryPage({ user, onOpenProfile }) {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const { data: alumni = [], isLoading } = useQuery({ queryKey: ["directory", q], queryFn: () => api(`/directory?q=${encodeURIComponent(q)}`) });

  return (
    <>
      <PageTitle
        eyebrow="ALUMNI NETWORK"
        title="Alumni directory"
        desc="Verified alumni registered in the database."
        action={<Button variant="secondary" onClick={onOpenProfile}>Update my profile</Button>}
      />
      <div className="directory-tools"><div className="search-box"><Search size={17} /><input placeholder="Search name, company, skill or department" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="people-grid">
        {alumni.map((p) => {
          const pr = p.profile || {};
          return (
            <div className="panel person-card" key={p._id}>
              <div className="person-top"><Avatar initials={initialsOf(p.name)} /><Badge tone="success">Verified alum</Badge></div>
              <h3>{p.name}</h3>
              <p>{pr.jobTitle || "Alumni member"}</p>
              <b>{pr.employer || "—"}</b>
              <small>{pr.batch ? `Batch ${pr.batch} · ` : ""}{pr.department || "Department not set"}</small>
              <div className="skill-tags">{[...(pr.skills || []), ...(pr.expertise || [])].slice(0, 4).map((s) => <span key={s}>{s}</span>)}</div>
              {user.role === "student" && (
                <Button onClick={() => nav(`/mentorship?mentorId=${p._id}&mentorName=${encodeURIComponent(p.name)}`)} variant="secondary" icon={MessageSquareText}>
                  Request mentorship
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {!isLoading && !alumni.length && <div className="panel"><p className="muted">No verified alumni match your search yet. Newly registered alumni appear here once verified in Administration.</p></div>}
    </>
  );
}

function MentorshipPage({ user }) {
  const qc = useQueryClient();
  const loc = useLocation();
  const params = new URLSearchParams(loc.search);
  const [mentorId, setMentorId] = useState(params.get("mentorId") || "");
  const [topic, setTopic] = useState("Career guidance");
  const [goal, setGoal] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: requests = [], isLoading } = useQuery({ queryKey: ["mentorship"], queryFn: () => api("/mentorship") });
  const { data: mentors = [] } = useQuery({ queryKey: ["directory", ""], queryFn: () => api("/directory") });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      await api("/mentorship", { method: "POST", body: { mentorId: mentorId || undefined, topic, goal } });
      setMsg("Mentorship request saved.");
      setGoal("");
      qc.invalidateQueries({ queryKey: ["mentorship"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const updateStatus = async (id, status) => {
    setMsg(""); setErr("");
    try {
      await api(`/mentorship/${id}`, { method: "PATCH", body: { status } });
      qc.invalidateQueries({ queryKey: ["mentorship"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <>
      <PageTitle eyebrow="GUIDANCE THAT GIVES BACK" title="Mentorship circle" desc="Connect students and alumni through tracked mentorship requests." />
      <AiMatchBox
        mode="mentors"
        user={user}
        items={mentors}
        placeholder="Describe your career goal or topic (e.g. product engineering, cloud prep)..."
        onSelect={(m) => { setMentorId(m.id); setMsg(`Selected AI-recommended mentor: ${m.title}`); }}
      />
      {user.role === "student" && (
        <form className="panel form-panel" onSubmit={submit}>
          <div className="panel-head"><div><h3>Request a mentor</h3><p>Choose an alumni mentor or leave open to any available mentor.</p></div></div>
          <div className="form-grid">
            <label>Preferred mentor
              <select value={mentorId} onChange={(e) => setMentorId(e.target.value)}>
                <option value="">Any available verified mentor</option>
                {mentors.map((m) => <option key={m._id} value={m._id}>{m.name}{m.profile?.employer ? ` (${m.profile.employer})` : ""}</option>)}
              </select>
            </label>
            <label>Focus area
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option>Career guidance</option><option>Technology</option><option>Entrepreneurship</option><option>Research</option>
              </select>
            </label>
            <label className="full">Goal & questions (min 10 chars)<textarea rows="3" value={goal} onChange={(e) => setGoal(e.target.value)} required /></label>
          </div>
          <div className="form-foot"><span /><Button type="submit" variant="primary" icon={Plus}>Send request</Button></div>
        </form>
      )}
      {msg && <div className="notice"><CheckCircle2 size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <div className="section-heading"><div><h2>Mentorship requests</h2><p>{isLoading ? "Loading..." : `${requests.length} record(s)`}</p></div></div>
      <div className="request-list">
        {requests.map((r) => (
          <div className="panel request-card" key={r._id}>
            <div className="request-person">
              <Avatar initials={initialsOf(r.studentId?.name || "ST")} color="mint" />
              <div>
                <b>{r.topic} · {r.studentId?.name || "Student"}</b>
                <small>{r.goal}</small>
                <span className="request-id">Mentor: {r.mentorId?.name || "Open to alumni"} · {fmtDate(r.createdAt)}</span>
              </div>
            </div>
            <Badge tone={statusTone(r.status)}>{prettyStatus(r.status)}</Badge>
            {["alumni", "faculty", "admin"].includes(user.role) && r.status === "PENDING" && (
              <div className="btn-row">
                <Button variant="primary" size="small" onClick={() => updateStatus(r._id, "ACCEPTED")}>Accept</Button>
                <Button size="small" onClick={() => updateStatus(r._id, "DECLINED")}>Decline</Button>
              </div>
            )}
            {["alumni", "faculty", "admin"].includes(user.role) && r.status === "ACCEPTED" && (
              <Button size="small" onClick={() => updateStatus(r._id, "COMPLETED")}>Mark completed</Button>
            )}
          </div>
        ))}
        {!isLoading && !requests.length && <div className="panel"><p className="muted">No mentorship requests yet.</p></div>}
      </div>
    </>
  );
}

function EventsPage({ user }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ title: "", venue: "", eventDate: "", timeLabel: "10:00 AM – 1:00 PM", capacity: 100, description: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: events = [], isLoading } = useQuery({ queryKey: ["events"], queryFn: () => api("/events") });

  const create = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      await api("/events", { method: "POST", body: f });
      setMsg(["faculty", "admin"].includes(user.role) ? "Event published." : "Event submitted for approval.");
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["events"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const rsvp = async (id) => {
    setMsg(""); setErr("");
    try {
      const res = await api(`/events/${id}/rsvp`, { method: "POST" });
      setMsg(res.registered ? "RSVP confirmed." : "RSVP cancelled.");
      qc.invalidateQueries({ queryKey: ["events"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="CAMPUS CONNECTIONS"
        title="Events, visits & reunions"
        desc="Campus events and alumni visits stored in MongoDB."
        action={<Button variant="primary" icon={Plus} onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "Create event"}</Button>}
      />
      {showForm && (
        <form className="panel form-panel" onSubmit={create}>
          <div className="panel-head"><div><h3>New campus event</h3></div></div>
          <div className="form-grid">
            <label>Event title<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
            <label>Venue<input value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} required /></label>
            <label>Date<input type="date" value={f.eventDate} onChange={(e) => setF({ ...f, eventDate: e.target.value })} required /></label>
            <label>Time<input value={f.timeLabel} onChange={(e) => setF({ ...f, timeLabel: e.target.value })} /></label>
            <label>Capacity<input type="number" min="1" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></label>
            <label className="full">Description<textarea rows="3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required /></label>
          </div>
          <div className="form-foot"><span /><Button type="submit" variant="primary" icon={Plus}>Save event</Button></div>
        </form>
      )}
      {msg && <div className="notice"><CalendarCheck size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <div className="event-list">
        {events.map((ev) => {
          const d = new Date(ev.eventDate);
          const joined = (ev.attendees || []).some((id) => String(id) === String(user._id || user.id));
          return (
            <div className="panel event-row" key={ev._id}>
              <div className="date-tile"><b>{d.getDate()}</b><span>{d.toLocaleString("en-US", { month: "short" }).toUpperCase()}</span></div>
              <div className="event-row-main">
                <Badge tone={statusTone(ev.status)}>{prettyStatus(ev.status)}</Badge>
                <h3>{ev.title}</h3>
                <p>{ev.description}</p>
                <small><MapPin size={13} />{ev.venue} <Clock3 size={13} />{ev.timeLabel || "TBD"} · {ev.attendees?.length || 0}/{ev.capacity} registered</small>
              </div>
              {ev.status === "PUBLISHED" && (
                <Button variant={joined ? "secondary" : "primary"} onClick={() => rsvp(ev._id)}>
                  {joined ? "Cancel RSVP" : "Register"} <ArrowUpRight size={14} />
                </Button>
              )}
            </div>
          );
        })}
        {!isLoading && !events.length && <div className="panel"><p className="muted">No events scheduled yet. Click "Create event" to add one.</p></div>}
      </div>
    </>
  );
}

function EvaluatorsPage({ user }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ projectTitle: "", department: "", domain: "", panelDate: "", slotsNeeded: 2 });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: panels = [], isLoading } = useQuery({ queryKey: ["evaluators"], queryFn: () => api("/evaluators") });

  const create = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      await api("/evaluators", { method: "POST", body: f });
      setMsg("Evaluation panel created.");
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["evaluators"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const join = async (id) => {
    setMsg(""); setErr("");
    try {
      await api(`/evaluators/${id}/join`, { method: "POST" });
      setMsg("Added you as an evaluator on this panel.");
      qc.invalidateQueries({ queryKey: ["evaluators"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="ACADEMIC INDUSTRY COLLABORATION"
        title="External evaluation network"
        desc="Coordinate alumni experts for project reviews and capstone panels."
        action={["faculty", "admin", "student"].includes(user.role) && <Button variant="primary" icon={Plus} onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "Request evaluator"}</Button>}
      />
      {showForm && (
        <form className="panel form-panel" onSubmit={create}>
          <div className="panel-head"><div><h3>Schedule evaluation panel</h3></div></div>
          <div className="form-grid">
            <label>Project / Event<input value={f.projectTitle} onChange={(e) => setF({ ...f, projectTitle: e.target.value })} required /></label>
            <label>Department<input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} required /></label>
            <label>Domain<input value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value })} required /></label>
            <label>Panel date<input type="date" value={f.panelDate} onChange={(e) => setF({ ...f, panelDate: e.target.value })} required /></label>
            <label>Evaluators needed<input type="number" min="1" max="10" value={f.slotsNeeded} onChange={(e) => setF({ ...f, slotsNeeded: e.target.value })} /></label>
          </div>
          <div className="form-foot"><span /><Button type="submit" variant="primary" icon={Plus}>Create panel</Button></div>
        </form>
      )}
      {msg && <div className="notice"><ClipboardCheck size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      <div className="panel table-panel">
        <table>
          <thead><tr><th>PROJECT / EVENT</th><th>DEPARTMENT</th><th>DOMAIN</th><th>DATE</th><th>SLOTS</th><th>STATUS</th><th>ACTION</th></tr></thead>
          <tbody>
            {panels.map((r) => {
              const joined = (r.evaluators || []).some((e) => String(e._id || e) === String(user._id || user.id));
              return (
                <tr key={r._id}>
                  <td><b>{r.projectTitle}</b></td><td>{r.department}</td><td>{r.domain}</td><td>{fmtDate(r.panelDate)}</td>
                  <td>{r.evaluators?.length || 0}/{r.slotsNeeded}</td>
                  <td><Badge tone={statusTone(r.status)}>{prettyStatus(r.status)}</Badge></td>
                  <td>{["alumni", "faculty", "admin"].includes(user.role) && !joined && r.status !== "COMPLETED" ? <Button size="small" onClick={() => join(r._id)}>Join panel</Button> : joined ? "Joined" : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!isLoading && !panels.length && <p className="muted" style={{ padding: 12 }}>No evaluation panels created yet.</p>}
      </div>
    </>
  );
}

function ImpactPage() {
  const { data: ov = {} } = useQuery({ queryKey: ["overview"], queryFn: () => api("/overview") });
  const totalRaised = ov.raisedMinor || 0;
  const assistPct = totalRaised ? Math.round(((ov.assistanceRaisedMinor || 0) / totalRaised) * 100) : 0;
  const projPct = totalRaised ? Math.round(((ov.projectRaisedMinor || 0) / totalRaised) * 100) : 0;
  const verifyPct = ov.totalUsers ? Math.round(((ov.verifiedUsers || 0) / ov.totalUsers) * 100) : 0;

  return (
    <>
      <PageTitle eyebrow="INSTITUTIONAL OUTCOMES" title="Impact & engagement reports" desc="Live figures aggregated from MongoDB records." />
      <div className="metric-grid">
        <Metric label="Total contributions" value={rupees(totalRaised)} change={`${ov.contributionCount ?? 0} payments`} sub="verified records" icon={CircleDollarSign} tone="green" />
        <Metric label="Assistance requests" value={ov.assistanceTotal ?? 0} change={`${ov.assistanceQueue ?? 0} in queue`} sub="student support" icon={GraduationCap} />
        <Metric label="Published opportunities" value={(ov.publishedInternships || 0) + (ov.publishedProjects || 0)} change={`${ov.publishedProjects ?? 0} projects`} sub={`${ov.publishedInternships ?? 0} internships`} icon={BriefcaseBusiness} tone="violet" />
        <Metric label="Mentorships & events" value={(ov.mentorshipsTotal || 0) + (ov.publishedEvents || 0)} change={`${ov.evaluationsTotal ?? 0} evaluations`} sub="live community records" icon={Handshake} tone="amber" />
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-head"><div><h3>Contribution breakdown</h3><p>Based on completed contributions</p></div></div>
          {[["Student fee assistance", assistPct, rupees(ov.assistanceRaisedMinor || 0)], ["Project sponsorship", projPct, rupees(ov.projectRaisedMinor || 0)]].map(([n, v, amt]) => (
            <div className="allocation" key={n}><div><b>{n} ({amt})</b><span>{v}%</span></div><Progress value={v} /></div>
          ))}
        </div>
        <div className="panel">
          <div className="panel-head"><div><h3>Account verification health</h3><p>Registered users in database</p></div></div>
          <div className="allocation"><div><b>Verified accounts ({ov.verifiedUsers || 0} of {ov.totalUsers || 0})</b><span>{verifyPct}%</span></div><Progress value={verifyPct} /></div>
        </div>
      </div>
    </>
  );
}

function AdminPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("Approvals");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: assistQueue = [] } = useQuery({ queryKey: ["admin", "assist-queue"], queryFn: () => api("/assistance/queue") });
  const { data: projQueue = [] } = useQuery({ queryKey: ["admin", "proj-queue"], queryFn: () => api("/projects/queue") });
  const { data: internQueue = [] } = useQuery({ queryKey: ["admin", "intern-queue"], queryFn: () => api("/internships/queue") });
  const { data: events = [] } = useQuery({ queryKey: ["events"], queryFn: () => api("/events") });
  const { data: users = [] } = useQuery({ queryKey: ["admin", "users"], queryFn: () => api("/admin/users") });
  const { data: logs = [] } = useQuery({ queryKey: ["admin", "logs"], queryFn: () => api("/admin/audit-logs"), enabled: tab === "Audit activity" });

  const pendingEvents = events.filter((e) => e.status === "PENDING");
  const pendingUsers = users.filter((u) => u.verificationStatus === "pending");

  const runAction = async (fn, successText) => {
    setMsg(""); setErr("");
    try {
      await fn();
      setMsg(successText);
      qc.invalidateQueries();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <>
      <PageTitle eyebrow="INSTITUTION CONTROL CENTRE" title="Administration" desc="Verify real-time registered users, review submissions, and inspect audit logs." />
      <div className="admin-tabs">
        {["Approvals", `User verification (${pendingUsers.length})`, "Audit activity", "Governance"].map((t) => {
          const key = t.startsWith("User verification") ? "User verification" : t;
          return <button className={tab === key ? "selected" : ""} onClick={() => setTab(key)} key={t}>{t}</button>;
        })}
      </div>
      {msg && <div className="notice"><CheckCircle2 size={17} />{msg}</div>}
      {err && <div className="notice error-notice"><AlertCircle size={17} />{err}</div>}

      {tab === "Approvals" && (
        <div className="panel table-panel">
          <div className="panel-head">
            <div><h3>Pending institutional approvals</h3><p>Publish or review submissions from students and alumni</p></div>
            <Badge tone="warning">{assistQueue.length + projQueue.length + internQueue.length + pendingEvents.length} pending</Badge>
          </div>
          <table>
            <thead><tr><th>SUBMISSION</th><th>SUBMITTED BY</th><th>TYPE</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {assistQueue.map((a) => (
                <tr key={a._id}>
                  <td><b>{a.need || "Fee assistance"}</b> · {rupees(a.requestedAmountMinor)}</td>
                  <td>{a.studentId?.name || "Student"}</td><td>Assistance</td>
                  <td><Badge tone={statusTone(a.status)}>{prettyStatus(a.status)}</Badge></td>
                  <td className="btn-row">
                    <Button size="small" variant="primary" onClick={() => runAction(() => api(`/assistance/${a._id}/review`, { method: "PATCH", body: { status: "PUBLISHED" } }), "Assistance published.")}>Publish</Button>
                    <Button size="small" onClick={() => runAction(() => api(`/assistance/${a._id}/review`, { method: "PATCH", body: { status: "REJECTED" } }), "Assistance rejected.")}>Reject</Button>
                  </td>
                </tr>
              ))}
              {projQueue.map((p) => (
                <tr key={p._id}>
                  <td><b>{p.title}</b> · {rupees(p.budgetMinor)}</td>
                  <td>{p.teamLeadId?.name || "Student"}</td><td>Project</td>
                  <td><Badge tone={statusTone(p.approvalStatus)}>{prettyStatus(p.approvalStatus)}</Badge></td>
                  <td className="btn-row">
                    <Button size="small" variant="primary" onClick={() => runAction(() => api(`/projects/${p._id}/approval`, { method: "PATCH", body: { approvalStatus: "PUBLISHED" } }), "Project published.")}>Publish</Button>
                    <Button size="small" onClick={() => runAction(() => api(`/projects/${p._id}/approval`, { method: "PATCH", body: { approvalStatus: "REJECTED" } }), "Project rejected.")}>Reject</Button>
                  </td>
                </tr>
              ))}
              {internQueue.map((i) => (
                <tr key={i._id}>
                  <td><b>{i.title}</b> · {i.company}</td>
                  <td>{i.publisherId?.name || "Alumni"}</td><td>Internship</td>
                  <td><Badge tone="warning">Pending</Badge></td>
                  <td className="btn-row">
                    <Button size="small" variant="primary" onClick={() => runAction(() => api(`/internships/${i._id}/publish`, { method: "PATCH" }), "Internship published.")}>Publish</Button>
                    <Button size="small" onClick={() => runAction(() => api(`/internships/${i._id}/reject`, { method: "PATCH" }), "Internship rejected.")}>Reject</Button>
                  </td>
                </tr>
              ))}
              {pendingEvents.map((ev) => (
                <tr key={ev._id}>
                  <td><b>{ev.title}</b> · {fmtDate(ev.eventDate)}</td>
                  <td>{ev.organizerId?.name || "Member"}</td><td>Event</td>
                  <td><Badge tone="warning">Pending</Badge></td>
                  <td className="btn-row">
                    <Button size="small" variant="primary" onClick={() => runAction(() => api(`/events/${ev._id}/status`, { method: "PATCH", body: { status: "PUBLISHED" } }), "Event published.")}>Publish</Button>
                    <Button size="small" onClick={() => runAction(() => api(`/events/${ev._id}/status`, { method: "PATCH", body: { status: "CANCELLED" } }), "Event cancelled.")}>Cancel</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {assistQueue.length + projQueue.length + internQueue.length + pendingEvents.length === 0 && <p className="muted" style={{ padding: 12 }}>All approval queues are clear.</p>}
        </div>
      )}

      {tab === "User verification" && (
        <div className="panel table-panel">
          <div className="panel-head"><div><h3>Registered users & verification</h3><p>Verify newly registered real-time students and alumni so they can submit requests and appear in the directory.</p></div><Badge tone="info">{users.length} total users</Badge></div>
          <table>
            <thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>PROFILE</th><th>VERIFICATION</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><b>{u.name}</b></td><td>{u.email}</td><td style={{ textTransform: "capitalize" }}>{u.role}</td>
                  <td>{u.profile?.department || "—"} {u.profile?.employer ? `· ${u.profile.employer}` : ""}</td>
                  <td><Badge tone={statusTone(u.verificationStatus)}>{prettyStatus(u.verificationStatus)}</Badge></td>
                  <td className="btn-row">
                    {u.verificationStatus !== "verified" && <Button size="small" variant="primary" onClick={() => runAction(() => api(`/admin/verification/${u._id}/approve`, { method: "POST" }), `${u.name} verified.`)}>Verify</Button>}
                    {u.verificationStatus !== "rejected" && <Button size="small" onClick={() => runAction(() => api(`/admin/verification/${u._id}/reject`, { method: "POST" }), `${u.name} rejected.`)}>Reject</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Audit activity" && (
        <div className="panel table-panel">
          <div className="panel-head"><div><h3>Audit trail</h3><p>Recent privileged and user actions recorded in MongoDB</p></div></div>
          <table>
            <thead><tr><th>TIME</th><th>ACTOR</th><th>ACTION</th><th>ENTITY</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id}><td>{fmtDate(l.createdAt)}</td><td>{l.actorId?.name || l.actorId?.email || "System"}</td><td><b>{l.action}</b></td><td>{l.entityType}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Governance" && (
        <div className="panel governance-panel">
          <h3>Governance & Institutional Controls</h3>
          <p>All accounts, submissions, contributions, and approvals are stored in MongoDB with server-side role checks and audit logging.</p>
          <ul>
            <li>New self-registered students and alumni start as <b>pending</b> until approved by faculty or admin.</li>
            <li>Student fee-assistance personal details stay hidden on alumni-facing endpoints.</li>
            <li>Contributions use idempotent webhook/order records and separate institutional allocation confirmation.</li>
          </ul>
        </div>
      )}
    </>
  );
}

function ProfileModal({ user, onClose, onSaved }) {
  const [f, setF] = useState({
    name: user.name || "",
    department: user.profile?.department || "",
    batch: user.profile?.batch || "",
    employer: user.profile?.employer || "",
    jobTitle: user.profile?.jobTitle || "",
    skills: (user.profile?.skills || []).join(", "),
  });
  const [err, setErr] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const updated = await api("/auth/profile", {
        method: "PATCH",
        body: {
          name: f.name.trim(),
          profile: {
            department: f.department.trim(),
            batch: f.batch.trim(),
            employer: f.employer.trim(),
            jobTitle: f.jobTitle.trim(),
            skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
          },
        },
      });
      onSaved(updated);
      onClose();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="panel modal-card" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="panel-head"><div><h3>Edit your profile</h3><p>Saved directly to your MongoDB user record.</p></div><button type="button" className="icon-btn" onClick={onClose}><X size={18} /></button></div>
        <div className="form-grid">
          <label>Full name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          <label>Department<input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></label>
          <label>{user.role === "alumni" ? "Batch / Graduation year" : "Year of study"}<input value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })} /></label>
          <label>Employer / Organization<input value={f.employer} onChange={(e) => setF({ ...f, employer: e.target.value })} /></label>
          <label>Job title / Role<input value={f.jobTitle} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} /></label>
          <label>Skills (comma-separated)<input value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></label>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="form-foot"><span /><Button type="submit" variant="primary">Save profile</Button></div>
      </form>
    </div>
  );
}

function BridgeAssistantWidget({ user, overview }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", text: `Hi ${user.name?.split(" ")[0] || "there"}! Ask me anything about Alumni Bridge workflows, verification, funding, internships, or mentorship.` },
  ]);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    if (text === undefined) setInput("");
    const nextHistory = [...messages, { role: "user", text: q }];
    setMessages(nextHistory);
    setBusy(true);
    try {
      const reply = await askBridgeAssistant({ question: q, user, overview, history: nextHistory });
      setMessages([...nextHistory, { role: "bot", text: reply }]);
      trackEvent("ai_chat_message");
    } catch (error) {
      setMessages([...nextHistory, { role: "bot", text: `AI error: ${error.message || "Unable to reach Firebase AI Logic."}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <div className="ai-chat-panel" role="dialog" aria-label="Alumni Bridge AI Assistant">
          <div className="ai-chat-head">
            <div><b>Alumni Bridge AI</b><small>Firebase AI Logic · Gemini</small></div>
            <button type="button" className="icon-btn" style={{ color: "#fff" }} onClick={() => setOpen(false)}><X size={17} /></button>
          </div>
          <div className="ai-chat-chips">
            {["How do I get verified?", "What is live right now?", "How does mentorship work?"].map((q) => (
              <button type="button" key={q} onClick={() => send(q)}>{q}</button>
            ))}
          </div>
          <div className="ai-chat-body">
            {messages.map((m, idx) => <div key={idx} className={`ai-msg ${m.role}`}>{m.text}</div>)}
            {busy && <div className="ai-msg bot">Thinking…</div>}
          </div>
          <form className="ai-chat-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input placeholder="Ask a question..." value={input} onChange={(e) => setInput(e.target.value)} />
            <Button type="submit" variant="primary" size="small" disabled={busy}>Send</Button>
          </form>
        </div>
      )}
      <button type="button" className="ai-fab" onClick={() => setOpen(!open)}>
        <Sparkles size={16} />{open ? "Close AI" : "Ask AI"}
      </button>
    </>
  );
}

function Shell({ user, setUser, onLogout }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const pageName = useMemo(() => [...navGroups.flatMap((g) => g.items)].find((x) => x[1] === location.pathname)?.[0] || "Overview", [location.pathname]);

  const { data: notifications = [] } = useQuery({ queryKey: ["notifications"], queryFn: () => api("/notifications") });
  const { data: ov = {} } = useQuery({ queryKey: ["overview"], queryFn: () => api("/overview") });
  useEffect(() => { trackEvent("page_view", { page_path: location.pathname }); }, [location.pathname]);
  const unread = notifications.filter((n) => !n.readAt).length;

  const markRead = async (id) => {
    await api(`/notifications/${id}/read`, { method: "PATCH" }).catch(() => {});
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "show" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={23} /></div>
          <div><b>alumni<span>bridge</span></b><small>INSTITUTIONAL NETWORK</small></div>
          <button className="mobile-close" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <div className="institution-switch"><div className="institution-logo">CU</div><div><b>Central University</b><small>Live workspace</small></div><ChevronRight size={15} /></div>
        <div className="sidebar-scroll">
          {navGroups.map((g) => (
            <div className="nav-group" key={g.label}>
              <div className="nav-label">{g.label}</div>
              {g.items.filter(([, path]) => path !== "/administration" || ["admin", "faculty"].includes(user.role)).map(([label, path, Icon]) => (
                <NavLink end={path === "/"} to={path} key={path} onClick={() => setOpen(false)} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                  <Icon size={18} /><span>{label}</span>
                  {label === "Administration" && (ov.pendingUsers || 0) > 0 && <i className="nav-count">{ov.pendingUsers}</i>}
                </NavLink>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><b>Need a hand?</b><p>Visit the help centre for platform guidance.</p><a href="mailto:alumni-office@college.edu">Contact support <ArrowUpRight size={13} /></a></div>
          <div className="user-mini">
            <Avatar initials={initialsOf(user.name)} small />
            <div onClick={() => setProfileOpen(true)} style={{ cursor: "pointer" }} title="Edit profile">
              <b>{user.name}</b><small>{user.role} · {user.verificationStatus}</small>
            </div>
            <button className="icon-btn" title="Sign out" onClick={onLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <ChevronRight size={14} /><b>{pageName}</b></div>
          <div className="topbar-right">
            <button className="icon-btn notification-btn" onClick={() => setNotificationsOpen(!notificationsOpen)}>
              <Bell size={18} />{unread > 0 && <i />}
            </button>
            {notificationsOpen && (
              <div className="notification-pop">
                <b>Notifications ({unread} unread)</b>
                {notifications.length ? notifications.slice(0, 6).map((n) => (
                  <p key={n._id} onClick={() => markRead(n._id)} style={{ cursor: "pointer", opacity: n.readAt ? 0.6 : 1 }}>
                    <span />{n.message}
                  </p>
                )) : <p>No notifications yet.</p>}
              </div>
            )}
            <div className="top-user" onClick={() => setProfileOpen(true)} style={{ cursor: "pointer" }} title="Edit profile">
              <Avatar initials={initialsOf(user.name)} small />
              <div><b>{user.name}</b><small>{user.role}</small></div>
            </div>
          </div>
        </header>

        <main className="content">
          {user.verificationStatus !== "verified" && (
            <div className="notice" style={{ marginTop: 0 }}>
              <AlertCircle size={18} />
              <div>
                <b>Account verification: {user.verificationStatus}</b>
                <p>{user.verificationStatus === "pending"
                  ? "Your account is saved in MongoDB and awaiting verification by a faculty or admin user before submitting requests, projects, or appearing in the alumni directory."
                  : "Your account verification was declined. Contact your institution administrator."}</p>
              </div>
            </div>
          )}
          <Routes>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/assistance" element={<AssistancePage user={user} />} />
            <Route path="/projects" element={<ProjectsPage user={user} />} />
            <Route path="/internships" element={<InternshipsPage user={user} />} />
            <Route path="/directory" element={<DirectoryPage user={user} onOpenProfile={() => setProfileOpen(true)} />} />
            <Route path="/mentorship" element={<MentorshipPage user={user} />} />
            <Route path="/events" element={<EventsPage user={user} />} />
            <Route path="/evaluators" element={<EvaluatorsPage user={user} />} />
            <Route path="/impact" element={<ImpactPage />} />
            <Route path="/administration" element={["admin", "faculty"].includes(user.role) ? <AdminPage /> : <Navigate to="/" />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        <footer className="app-footer"><span>© 2026 Alumni Bridge · Central University</span><span>Connected to live MongoDB API</span></footer>
      </div>
      {profileOpen && <ProfileModal user={user} onClose={() => setProfileOpen(false)} onSaved={(u) => { setUser(u); qc.invalidateQueries(); }} />}
      <BridgeAssistantWidget user={user} overview={ov} />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const nav = useNavigate();
  const qc = useQueryClient();

  useEffect(() => { api("/auth/me").then(setUser).catch(() => setUser(null)); }, []);
  const logout = async () => {
    try { await api("/auth/logout", { method: "POST" }); }
    finally { qc.clear(); setUser(null); nav("/"); }
  };

  if (user === undefined) return <div className="loading-screen"><div className="brand-mark"><GraduationCap /></div><b>Alumni Bridge</b><span>Preparing your workspace…</span></div>;
  if (!user) return <Login onAuth={(u) => { qc.clear(); setUser(u); nav("/"); }} />;
  return <Shell user={user} setUser={setUser} onLogout={logout} />;
}
