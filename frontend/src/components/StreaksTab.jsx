import React from "react";
import { computeCurrentStreak, getPastDateKeys } from "../utils/storage";

export default function StreaksTab({ habits, focusSessions }) {
  const last30 = getPastDateKeys(30);
  const last7Set = new Set(getPastDateKeys(7));

  const bestStreak = habits.reduce((best, h) => {
    const s = computeCurrentStreak(h.completedDates);
    return s > best ? s : best;
  }, 0);

  const weekFocusMins = focusSessions
    .filter((s) => last7Set.has(s.date))
    .reduce((sum, s) => sum + s.minutes, 0);

  return (
    <>
      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Active Habits</span>
          <strong className="stat-value">{habits.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Best Current Streak</span>
          <strong className="stat-value">{bestStreak}d</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Focus (Last 7 Days)</span>
          <strong className="stat-value">{weekFocusMins}m</strong>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2>30-Day Consistency</h2>
            <p className="muted">Each square represents a day over the last 30 days</p>
          </div>
        </div>

        {habits.length === 0 ? (
          <p className="empty-state">Add habits on the Today tab to see your 30-day streak grid.</p>
        ) : (
          <div className="streaks-container">
            {habits.map((habit) => {
              const set = new Set(habit.completedDates || []);
              const streak = computeCurrentStreak(habit.completedDates);
              const hits30 = last30.filter((k) => set.has(k)).length;
              const rate = Math.round((hits30 / 30) * 100);

              return (
                <div key={habit.id} className="streak-row">
                  <div className="streak-row-top">
                    <span className="streak-row-title">{habit.name}</span>
                    <span className="streak-row-meta">
                      🔥 {streak}d streak • {hits30}/30 days ({rate}%)
                    </span>
                  </div>
                  <div className="heatmap-30">
                    {last30.map((key) => (
                      <div
                        key={key}
                        className={`heat-cell ${set.has(key) ? "filled" : ""}`}
                        title={`${key}${set.has(key) ? " — Done" : ""}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
