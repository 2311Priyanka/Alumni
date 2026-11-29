import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, rupees } from "../api";
export default function Review() {
  const qc = useQueryClient(); const { data = [] } = useQuery({ queryKey: ["queue"], queryFn: () => api("/assistance/queue") });
  const act = (id, status) => api(`/assistance/${id}/review`, { method: "PATCH", body: { status } }).then(() => qc.invalidateQueries({ queryKey: ["queue"] }));
  return (<><h2>Review queue</h2>{data.map((a) => (<div className="card" key={a._id}><b>{a.studentId?.name}</b> · {rupees(a.requestedAmountMinor)} · <small>{a.status}</small><p>{a.reason}</p>
    {["UNDER_REVIEW", "NEEDS_INFORMATION", "APPROVED", "PUBLISHED", "REJECTED"].map((s) => <button key={s} onClick={() => act(a._id, s)}>{s.replace("_", " ").toLowerCase()}</button>)}</div>))}
    {!data.length && <p>Queue is clear.</p>}</>);
}
