import { useQuery } from "@tanstack/react-query";
import { api, rupees } from "../api";
export default function Projects() {
  const { data = [] } = useQuery({ queryKey: ["projects"], queryFn: () => api("/projects") });
  return (<><h2>Sponsor a project</h2>{data.map((p) => {
    const pct = Math.min(100, Math.round((p.fundedMinor / p.budgetMinor) * 100));
    return (<div className="card" key={p._id}><h3>{p.title}</h3><p>{p.abstract}</p>
      <progress value={pct} max="100" aria-label="Funding progress" /> <small>{rupees(p.fundedMinor)} of {rupees(p.budgetMinor)}</small>
      <ul>{p.milestones.map((m, i) => <li key={i}>{m.done ? "✓" : "○"} {m.title}</li>)}</ul></div>);
  })}{!data.length && <p>No published projects yet.</p>}</>);
}
