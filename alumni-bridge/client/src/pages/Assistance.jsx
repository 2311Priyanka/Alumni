import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, rupees } from "../api";

const FLOW = ["SUBMITTED", "UNDER_REVIEW", "VERIFIED", "APPROVED", "PUBLISHED", "FULLY_FUNDED", "ALLOCATION_CONFIRMED"];
export default function Assistance({ user }) {
  const qc = useQueryClient(); const student = user.role === "student";
  const { data = [] } = useQuery({ queryKey: ["assist", user.role], queryFn: () => api(student ? "/assistance/mine" : "/assistance/published") });
  const [f, setF] = useState({ reason: "", amount: "" }); const [msg, setMsg] = useState("");
  const create = async () => { try { await api("/assistance", { method: "POST", body: { reason: f.reason, requestedAmountMinor: Math.round(f.amount * 100) } }); setF({ reason: "", amount: "" }); qc.invalidateQueries({ queryKey: ["assist"] }); } catch (e) { setMsg(e.message); } };
  const pay = async (id) => {
    try { const o = await api("/contributions/order", { method: "POST", body: { targetType: "assistance", targetId: id, amountMinor: 50000 } });
      new window.Razorpay({ key: o.key, order_id: o.orderId, amount: o.amount, name: "Alumni Bridge" }).open(); } catch (e) { setMsg(e.message); }
  };
  return (<>
    <h2>{student ? "My fee-assistance requests" : "Students you can support"}</h2>
    {student && <div className="card"><textarea placeholder="Describe your need (20+ characters)" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
      <input type="number" placeholder="Amount in ₹" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <button className="primary" onClick={create}>Submit request</button></div>}
    {msg && <p role="alert" className="err">{msg}</p>}
    {data.map((a) => (<div className="card" key={a._id}>
      <p>{a.reason}</p><b>{rupees(a.requestedAmountMinor)}</b>
      {student ? <ol className="timeline">{FLOW.map((s) => <li key={s} className={a.history?.some((h) => h.status === s) ? "done" : ""}>{s.replace(/_/g, " ").toLowerCase()}</li>)}</ol>
        : <button className="primary" onClick={() => pay(a._id)}>Contribute ₹500 (sandbox)</button>}
    </div>))}
    {!data.length && <p>Nothing here yet.</p>}
  </>);
}
