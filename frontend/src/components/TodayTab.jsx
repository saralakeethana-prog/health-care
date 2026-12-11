import React, { useEffect, useRef, useState } from "react";
import { computeCurrentStreak, getPastDateKeys, toDateKey } from "../utils/storage";

const PRESETS = [
  { minutes: 25, mode: "Focus", label: "25m Focus" },
  { minutes: 5, mode: "Short Break", label: "5m Break" },
  { minutes: 15, mode: "Long Break", label: "15m Long" },
];

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Audio unavailable
  }
}

export default function TodayTab({
  habits,
  focusSessions,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  onAddSession,
  onToast,
}) {
  const [habitInput, setHabitInput] = useState("");
  const [timerMode, setTimerMode] = useState("Focus");
  const [durationSec, setDurationSec] = useState(25 * 60);
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [customMins, setCustomMins] = useState(25);
  const [focusLabel, setFocusLabel] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const endAtRef = useRef(null);

  const today = toDateKey();
  const last7 = getPastDateKeys(7);

  const doneCount = habits.filter((h) => (h.completedDates || []).includes(today)).length;
  const pct = habits.length === 0 ? 0 : Math.round((doneCount / habits.length) * 100);

  const todaySessions = focusSessions.filter((s) => s.date === today);
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.minutes, 0);

  useEffect(() => {
    document.title = isRunning
      ? `${formatClock(remainingSec)} • Cadence`
      : "Cadence — Routine & Habit Companion";
  }, [isRunning, remainingSec]);

  useEffect(() => {
    if (!isRunning) return;
    endAtRef.current = Date.now() + remainingSec * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(id);
        setIsRunning(false);
        playChime();
        if (timerMode === "Focus") {
          onAddSession({
            minutes: Math.round(durationSec / 60),
            mode: timerMode,
            label: focusLabel.trim() || timerMode,
          });
          onToast("Focus session logged!");
        } else {
          onToast("Break finished!");
        }
        setRemainingSec(durationSec);
      }
    }, 250);
    return () => clearInterval(id);
  }, [isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  function selectPreset(minutes, mode) {
    setIsRunning(false);
    setTimerMode(mode);
    setDurationSec(minutes * 60);
    setRemainingSec(minutes * 60);
    setCustomMins(minutes);
  }

  function handleCustomMinutes(val) {
    const mins = Math.max(1, Math.min(180, Number(val) || 25));
    setIsRunning(false);
    setCustomMins(mins);
    setDurationSec(mins * 60);
    setRemainingSec(mins * 60);
  }

  function handleLogDone() {
    const elapsedSec = durationSec - remainingSec;
    const mins = elapsedSec >= 60 ? Math.round(elapsedSec / 60) : Math.round(durationSec / 60);
    setIsRunning(false);
    onAddSession({
      minutes: mins,
      mode: timerMode,
      label: focusLabel.trim() || timerMode,
    });
    setRemainingSec(durationSec);
    onToast(`Logged ${mins}m session`);
  }

  function handleHabitSubmit(e) {
    e.preventDefault();
    const trimmed = habitInput.trim();
    if (!trimmed) return;
    onAddHabit(trimmed);
    setHabitInput("");
  }

  return (
    <div className="today-grid">
      {/* Daily Habits */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2>Daily Habits</h2>
            <p className="muted">
              {doneCount} / {habits.length} completed today
            </p>
          </div>
          <span className="pill">{pct}%</span>
        </div>

        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <form className="inline-form" onSubmit={handleHabitSubmit}>
          <input
            type="text"
            value={habitInput}
            onChange={(e) => setHabitInput(e.target.value)}
            placeholder="Add a daily habit (e.g., Read 20 mins)..."
            maxLength={60}
            required
          />
          <button type="submit" className="primary-btn">
            Add
          </button>
        </form>

        {habits.length === 0 ? (
          <p className="empty-state">No habits yet. Add one above to start building your streak.</p>
        ) : (
          <ul className="habit-list">
            {habits.map((habit) => {
              const completedSet = new Set(habit.completedDates || []);
              const isDoneToday = completedSet.has(today);
              const streak = computeCurrentStreak(habit.completedDates);

              return (
                <li key={habit.id} className={`habit-item ${isDoneToday ? "done" : ""}`}>
                  <div className="habit-left">
                    <button
                      type="button"
                      className="habit-check"
                      aria-label={`Toggle ${habit.name}`}
                      onClick={() => onToggleHabit(habit.id)}
                    >
                      {isDoneToday ? "✓" : ""}
                    </button>
                    <span className="habit-name">{habit.name}</span>
                  </div>

                  <div className="habit-right">
                    <div className="mini-dots" title="Last 7 days">
                      {last7.map((key) => (
                        <span
                          key={key}
                          className={`mini-dot ${completedSet.has(key) ? "filled" : ""}`}
                          title={key}
                        />
                      ))}
                    </div>
                    <span className="streak-badge">{streak > 0 ? `🔥 ${streak}d` : "0d"}</span>
                    <button
                      type="button"
                      className="delete-btn"
                      title="Delete habit"
                      onClick={() => onDeleteHabit(habit.id)}
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Focus Timer */}
      <div className="card focus-card">
        <div className="card-header">
          <div>
            <h2>Focus Session</h2>
            <p className="muted">
              {todaySessions.length} session{todaySessions.length === 1 ? "" : "s"} • {todayMinutes} mins today
            </p>
          </div>
          <span className="pill">{timerMode}</span>
        </div>

        <div className="preset-row" role="group" aria-label="Timer presets">
          {PRESETS.map((p) => (
            <button
              key={p.mode}
              type="button"
              className={`preset-btn ${timerMode === p.mode ? "active" : ""}`}
              onClick={() => selectPreset(p.minutes, p.mode)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="timer-display">{formatClock(remainingSec)}</div>

        <div className="custom-timer-row">
          <input
            type="text"
            value={focusLabel}
            onChange={(e) => setFocusLabel(e.target.value)}
            placeholder="What are you focusing on? (optional)"
            maxLength={50}
          />
          <div className="custom-mins">
            <input
              type="number"
              min={1}
              max={180}
              value={customMins}
              aria-label="Custom minutes"
              onChange={(e) => handleCustomMinutes(e.target.value)}
            />
            <span>min</span>
          </div>
        </div>

        <div className="timer-controls">
          <button
            type="button"
            className="primary-btn"
            onClick={() => setIsRunning((r) => !r)}
          >
            {isRunning ? "Pause" : "Start"}
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              setIsRunning(false);
              setRemainingSec(durationSec);
            }}
          >
            Reset
          </button>
          <button
            type="button"
            className="secondary-btn"
            title="Log session now"
            onClick={handleLogDone}
          >
            Log Done
          </button>
        </div>

        <div className="session-log-wrap">
          <h3>Today&apos;s Sessions</h3>
          {todaySessions.length === 0 ? (
            <p className="empty-state">No completed sessions today yet.</p>
          ) : (
            <ul className="session-log">
              {todaySessions.map((s) => (
                <li key={s.id} className="session-item">
                  <span>
                    {s.label} ({s.minutes}m)
                  </span>
                  <span className="muted">{s.finishedAt}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
