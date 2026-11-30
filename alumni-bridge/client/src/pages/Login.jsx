import { useState } from "react";
import { api } from "../api";

export default function Login({ onAuth }) {
  const [f, setF] = useState({
    name: "", email: "", password: "", role: "student",
    department: "", batch: "", employer: "", jobTitle: "",
  });
  const [reg, setReg] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => { setErr(""); setF({ ...f, [k]: e.target.value }); };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (reg && f.name.trim().length < 2) return setErr("Full name must be at least 2 characters.");
    if (!f.email.trim()) return setErr("Email is required.");
    if (reg && f.password.length < 8) return setErr("Password must be at least 8 characters.");
    if (!reg && !f.password) return setErr("Password is required.");

    setBusy(true);
    try {
      const payload = reg
        ? {
            name: f.name.trim(),
            email: f.email.trim(),
            password: f.password,
            role: f.role,
            profile: {
              department: f.department.trim() || undefined,
              batch: f.batch.trim() || undefined,
              employer: f.role === "alumni" ? f.employer.trim() || undefined : undefined,
              jobTitle: f.role === "alumni" ? f.jobTitle.trim() || undefined : undefined,
            },
          }
        : { email: f.email.trim(), password: f.password };
      onAuth(await api(reg ? "/auth/register" : "/auth/login", { method: "POST", body: payload }));
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="login" onSubmit={submit}>
      <h1>Alumni Bridge</h1>
      <p>Connecting Generations. Empowering Futures.</p>
      {reg && <input placeholder="Full name" value={f.name} onChange={set("name")} aria-label="Full name" required />}
      <input type="email" placeholder="College email" value={f.email} onChange={set("email")} aria-label="Email" required />
      <input type="password" placeholder={reg ? "Password (8+ characters)" : "Password"} value={f.password} onChange={set("password")} aria-label="Password" required />
      {reg && (
        <>
          <select value={f.role} onChange={set("role")} aria-label="Role">
            <option value="student">Student</option>
            <option value="alumni">Alumni</option>
          </select>
          <input placeholder="Department (e.g. Computer Science)" value={f.department} onChange={set("department")} aria-label="Department" />
          <input placeholder={f.role === "alumni" ? "Graduation batch (e.g. 2019)" : "Year of study (e.g. III Year)"} value={f.batch} onChange={set("batch")} aria-label="Batch or year" />
          {f.role === "alumni" && (
            <>
              <input placeholder="Current company / organization" value={f.employer} onChange={set("employer")} aria-label="Company" />
              <input placeholder="Job title / role" value={f.jobTitle} onChange={set("jobTitle")} aria-label="Job title" />
            </>
          )}
        </>
      )}
      {err && <p role="alert" className="err">{err}</p>}
      <button type="submit" className="primary" disabled={busy}>{busy ? "Please wait..." : reg ? "Create account" : "Sign in"}</button>
      <button type="button" onClick={() => { setReg(!reg); setErr(""); }}>{reg ? "I have an account" : "Create an account"}</button>
    </form>
  );
}
