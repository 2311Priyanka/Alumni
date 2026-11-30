const API_BASE = `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/v1`;

export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach API server. Please ensure the backend is running.");
  }
  const text = await res.text();
  let data = {};
  if (text) {
    try { data = JSON.parse(text); } catch { data = { error: text }; }
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
export const rupees = (minor = 0) => "₹" + Math.round(Number(minor || 0) / 100).toLocaleString("en-IN");
