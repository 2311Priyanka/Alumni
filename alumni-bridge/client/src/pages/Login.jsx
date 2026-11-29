import { useState } from "react";
import { api } from "../api";
export default function Login({ onAuth }) {
  const [f, setF] = useState({ name: "", email: "", password: "", role: "student" }); const [reg, setReg] = useState(false); const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => { try { onAuth(await api(reg ? "/auth/register" : "/auth/login", { method: "POST", body: f })); } catch (e) { setErr(e.message); } };
  return (
    <div className="login"><h1>Alumni Bridge</h1><p>Connecting Generations. Empowering Futures.</p>
      {reg && <input placeholder="Full name" value={f.name} onChange={set("name")} aria-label="Full name" />}
      <input placeholder="College email" value={f.email} onChange={set("email")} aria-label="Email" />
      <input type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set("password")} aria-label="Password" />
      {reg && <select value={f.role} onChange={set("role")} aria-label="Role"><option value="student">Student</option><option value="alumni">Alumni</option></select>}
      {err && <p role="alert" className="err">{err}</p>}
      <button className="primary" onClick={submit}>{reg ? "Create account" : "Sign in"}</button>
      <button onClick={() => setReg(!reg)}>{reg ? "I have an account" : "Create an account"}</button>
    </div>);
}
