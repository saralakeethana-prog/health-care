export const STORAGE_KEY = "cadence_companion_v1";

export const DEFAULT_STATE = {
  theme: "dark",
  habits: [
    { id: "starter-1", name: "Drink 2L water", completedDates: [], createdAt: new Date().toISOString() },
    { id: "starter-2", name: "20m walk or stretch", completedDates: [], createdAt: new Date().toISOString() },
    { id: "starter-3", name: "2x 25m deep study", completedDates: [], createdAt: new Date().toISOString() },
    { id: "starter-4", name: "Eat 1 wholesome meal", completedDates: [], createdAt: new Date().toISOString() },
    { id: "starter-5", name: "Screens off 30m before bed", completedDates: [], createdAt: new Date().toISOString() },
    { id: "starter-6", name: "Read 15m or Meditate 10m", completedDates: [], createdAt: new Date().toISOString() },
  ],
  focusSessions: [],
  reflections: [],
};

export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPastDateKeys(days) {
  const keys = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

export function getWeekStartLabel(date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return `Week of ${d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
}

export function computeCurrentStreak(completedDates) {
  const set = new Set(completedDates || []);
  const todayKey = toDateKey();
  const d = new Date();
  if (!set.has(todayKey)) {
    d.setDate(d.getDate() - 1);
  }
  let streak = 0;
  while (set.has(toDateKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      theme: parsed.theme === "light" ? "light" : "dark",
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}
