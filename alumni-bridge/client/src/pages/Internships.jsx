import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
export default function Internships({ user }) {
  const { data = [] } = useQuery({ queryKey: ["intern"], queryFn: () => api("/internships") });
  const apply = (id) => api(`/internships/${id}/applications`, { method: "POST", body: {} }).then(() => alert("Applied")).catch((e) => alert(e.message));
  return (<><h2>Internships from alumni</h2>{data.map((i) => (<div className="card" key={i._id}><h3>{i.title}</h3><p>{i.description}</p><small>{i.location} · apply by {new Date(i.deadline).toLocaleDateString()}</small>
    {user.role === "student" && <div><button className="primary" onClick={() => apply(i._id)}>Apply</button></div>}</div>))}</>);
}
