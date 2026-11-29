export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`/api/v1${path}`, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
export const rupees = (minor) => "₹" + (minor / 100).toLocaleString("en-IN");
