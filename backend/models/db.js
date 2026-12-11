import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, process.env.DB_PATH || "./cadence.db");

export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS habit_completions (
    habit_id TEXT NOT NULL,
    date TEXT NOT NULL,
    PRIMARY KEY (habit_id, date),
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    mode TEXT NOT NULL,
    label TEXT DEFAULT '',
    finished_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reflections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_label TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    well TEXT DEFAULT '',
    blocker TEXT DEFAULT '',
    next TEXT DEFAULT '',
    rating INTEGER NOT NULL
  );
`);

const STARTER_HABITS = [
  { id: "starter-1", name: "Drink 2L water" },
  { id: "starter-2", name: "20m walk or stretch" },
  { id: "starter-3", name: "2x 25m deep study" },
  { id: "starter-4", name: "Eat 1 wholesome meal" },
  { id: "starter-5", name: "Screens off 30m before bed" },
  { id: "starter-6", name: "Read 15m or Meditate 10m" },
];

function seedIfNeeded() {
  const seeded = db.prepare("SELECT value FROM settings WHERE key = 'seeded'").get();
  if (seeded) return;

  const habitCount = db.prepare("SELECT COUNT(*) AS count FROM habits").get().count;
  if (habitCount === 0) {
    const insertHabit = db.prepare(
      "INSERT INTO habits (id, name, created_at) VALUES (?, ?, ?)"
    );
    const now = new Date().toISOString();
    for (const h of STARTER_HABITS) {
      insertHabit.run(h.id, h.name, now);
    }
  }

  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', 'dark')").run();
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded', 'true')").run();
}

seedIfNeeded();

export function getHabitsWithDates() {
  const habits = db.prepare("SELECT id, name, created_at FROM habits ORDER BY rowid ASC").all();
  const completions = db
    .prepare("SELECT habit_id, date FROM habit_completions ORDER BY date ASC")
    .all();

  const map = new Map();
  for (const c of completions) {
    if (!map.has(c.habit_id)) map.set(c.habit_id, []);
    map.get(c.habit_id).push(c.date);
  }

  return habits.map((h) => ({
    id: h.id,
    name: h.name,
    completedDates: map.get(h.id) || [],
    createdAt: h.created_at,
  }));
}

export function getFocusSessions() {
  return db
    .prepare(
      "SELECT id, date, minutes, mode, label, finished_at AS finishedAt FROM focus_sessions ORDER BY id DESC"
    )
    .all();
}

export function getReflections() {
  return db
    .prepare(
      "SELECT id, week_label AS weekLabel, saved_at AS savedAt, well, blocker, next, rating FROM reflections ORDER BY id DESC"
    )
    .all();
}

export function getTheme() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'theme'").get();
  return row?.value === "light" ? "light" : "dark";
}

export function setTheme(theme) {
  const normalized = theme === "light" ? "light" : "dark";
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('theme', ?)").run(normalized);
  return normalized;
}

export function getFullState() {
  return {
    theme: getTheme(),
    habits: getHabitsWithDates(),
    focusSessions: getFocusSessions(),
    reflections: getReflections(),
  };
}

export function replaceFullState(state) {
  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM habit_completions; DELETE FROM habits; DELETE FROM focus_sessions; DELETE FROM reflections;");

    setTheme(state.theme);

    const insertHabit = db.prepare(
      "INSERT INTO habits (id, name, created_at) VALUES (?, ?, ?)"
    );
    const insertCompletion = db.prepare(
      "INSERT OR IGNORE INTO habit_completions (habit_id, date) VALUES (?, ?)"
    );
    for (const h of state.habits || []) {
      const id = String(h.id);
      insertHabit.run(id, String(h.name || "Untitled"), h.createdAt || new Date().toISOString());
      for (const date of h.completedDates || []) {
        insertCompletion.run(id, String(date));
      }
    }

    const insertFocus = db.prepare(
      "INSERT INTO focus_sessions (date, minutes, mode, label, finished_at) VALUES (?, ?, ?, ?, ?)"
    );
    for (const s of [...(state.focusSessions || [])].reverse()) {
      insertFocus.run(
        String(s.date || ""),
        Number(s.minutes) || 0,
        String(s.mode || "Focus"),
        String(s.label || ""),
        String(s.finishedAt || "")
      );
    }

    const insertReflection = db.prepare(
      "INSERT INTO reflections (week_label, saved_at, well, blocker, next, rating) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const r of [...(state.reflections || [])].reverse()) {
      insertReflection.run(
        String(r.weekLabel || ""),
        String(r.savedAt || ""),
        String(r.well || ""),
        String(r.blocker || ""),
        String(r.next || ""),
        Number(r.rating) || 4
      );
    }

    db.exec("COMMIT");
    return getFullState();
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
