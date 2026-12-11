async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  getState: () => request("/api/state"),
  setTheme: (theme) =>
    request("/api/theme", { method: "PATCH", body: JSON.stringify({ theme }) }),
  addHabit: (name) =>
    request("/api/habits", { method: "POST", body: JSON.stringify({ name }) }),
  toggleHabit: (id, date) =>
    request(`/api/habits/${encodeURIComponent(id)}/toggle`, {
      method: "POST",
      body: JSON.stringify({ date }),
    }),
  deleteHabit: (id) =>
    request(`/api/habits/${encodeURIComponent(id)}`, { method: "DELETE" }),
  addFocusSession: (session) =>
    request("/api/focus", { method: "POST", body: JSON.stringify(session) }),
  addReflection: (reflection) =>
    request("/api/reflections", { method: "POST", body: JSON.stringify(reflection) }),
  deleteReflection: (id) =>
    request(`/api/reflections/${encodeURIComponent(id)}`, { method: "DELETE" }),
  importState: (state) =>
    request("/api/import", { method: "POST", body: JSON.stringify(state) }),
};
