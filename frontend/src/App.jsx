import React, { useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import TodayTab from "./components/TodayTab";
import StreaksTab from "./components/StreaksTab";
import ReflectTab from "./components/ReflectTab";
import { STORAGE_KEY, loadState, toDateKey } from "./utils/storage";
import { api } from "./utils/api";

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState("today");
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getState()
      .then((serverState) => {
        if (!cancelled) setState(serverState);
      })
      .catch(() => {
        showToast("Backend offline — using local cache");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
  }, [state.theme]);

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2200);
  }

  async function handleToggleTheme() {
    const nextTheme = state.theme === "dark" ? "light" : "dark";
    setState((prev) => ({ ...prev, theme: nextTheme }));
    try {
      await api.setTheme(nextTheme);
    } catch {
      showToast("Failed to save theme to backend");
    }
  }

  async function handleAddHabit(name) {
    try {
      const created = await api.addHabit(name);
      setState((prev) => ({
        ...prev,
        habits: [...prev.habits, created],
      }));
    } catch {
      showToast("Failed to save habit");
    }
  }

  async function handleToggleHabit(id) {
    const today = toDateKey();
    try {
      const updated = await api.toggleHabit(id, today);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? updated : h)),
      }));
    } catch {
      showToast("Failed to update habit");
    }
  }

  async function handleDeleteHabit(id) {
    try {
      await api.deleteHabit(id);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
      showToast("Habit removed");
    } catch {
      showToast("Failed to delete habit");
    }
  }

  async function handleAddSession({ minutes, mode, label }) {
    if (minutes <= 0) return;
    const payload = {
      date: toDateKey(),
      minutes,
      mode,
      label,
      finishedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    try {
      const created = await api.addFocusSession(payload);
      setState((prev) => ({
        ...prev,
        focusSessions: [created, ...prev.focusSessions],
      }));
    } catch {
      showToast("Failed to save focus session");
    }
  }

  async function handleAddReflection({ weekLabel, well, blocker, next, rating }) {
    const payload = {
      weekLabel,
      savedAt: toDateKey(),
      well,
      blocker,
      next,
      rating,
    };
    try {
      const created = await api.addReflection(payload);
      setState((prev) => ({
        ...prev,
        reflections: [created, ...prev.reflections],
      }));
      showToast("Weekly reflection saved");
    } catch {
      showToast("Failed to save reflection");
    }
  }

  async function handleDeleteReflection(id) {
    try {
      await api.deleteReflection(id);
      setState((prev) => ({
        ...prev,
        reflections: prev.reflections.filter((r) => r.id !== id),
      }));
    } catch {
      showToast("Failed to delete reflection");
    }
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cadence-backup-${toDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup exported");
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (
        !Array.isArray(parsed.habits) ||
        !Array.isArray(parsed.focusSessions) ||
        !Array.isArray(parsed.reflections)
      ) {
        throw new Error("Invalid backup format");
      }
      const imported = await api.importState({
        theme: parsed.theme === "light" ? "light" : "dark",
        habits: parsed.habits,
        focusSessions: parsed.focusSessions,
        reflections: parsed.reflections,
      });
      setState(imported);
      showToast("Backup imported to SQLite");
    } catch {
      showToast("Invalid JSON backup file");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onExport={handleExport}
        onImport={handleImport}
      />

      <main>
        {activeTab === "today" && (
          <TodayTab
            habits={state.habits}
            focusSessions={state.focusSessions}
            onAddHabit={handleAddHabit}
            onToggleHabit={handleToggleHabit}
            onDeleteHabit={handleDeleteHabit}
            onAddSession={handleAddSession}
            onToast={showToast}
          />
        )}
        {activeTab === "streaks" && (
          <StreaksTab habits={state.habits} focusSessions={state.focusSessions} />
        )}
        {activeTab === "reflect" && (
          <ReflectTab
            reflections={state.reflections}
            onAddReflection={handleAddReflection}
            onDeleteReflection={handleDeleteReflection}
          />
        )}
      </main>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
