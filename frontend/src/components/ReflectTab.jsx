import React, { useState } from "react";
import { getWeekStartLabel } from "../utils/storage";

export default function ReflectTab({ reflections, onAddReflection, onDeleteReflection }) {
  const [well, setWell] = useState("");
  const [blocker, setBlocker] = useState("");
  const [next, setNext] = useState("");
  const [rating, setRating] = useState(3);

  const weekLabel = getWeekStartLabel();

  function handleSubmit(e) {
    e.preventDefault();
    if (!well.trim() || !next.trim()) return;
    onAddReflection({
      weekLabel,
      well: well.trim(),
      blocker: blocker.trim(),
      next: next.trim(),
      rating,
    });
    setWell("");
    setBlocker("");
    setNext("");
  }

  return (
    <div className="reflect-grid">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>Weekly Reflection</h2>
            <p className="muted">{weekLabel}</p>
          </div>
        </div>

        <form className="reflect-form" onSubmit={handleSubmit}>
          <label>
            <span>What went well this week?</span>
            <textarea
              rows={3}
              value={well}
              onChange={(e) => setWell(e.target.value)}
              placeholder="Wins, habits that stuck, good energy..."
              required
            />
          </label>

          <label>
            <span>What got in the way?</span>
            <textarea
              rows={3}
              value={blocker}
              onChange={(e) => setBlocker(e.target.value)}
              placeholder="Distractions, low sleep, overcommitting..."
            />
          </label>

          <label>
            <span>One focus for next week</span>
            <input
              type="text"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="Keep it simple and specific..."
              maxLength={120}
              required
            />
          </label>

          <div className="rating-row">
            <span>Week Rating</span>
            <div className="rating-pills" role="radiogroup" aria-label="Week rating">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`rate-btn ${rating === num ? "active" : ""}`}
                  onClick={() => setRating(num)}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="primary-btn">
            Save Reflection
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2>Past Reflections</h2>
            <p className="muted">Saved locally in your browser</p>
          </div>
        </div>

        {reflections.length === 0 ? (
          <p className="empty-state">No reflections saved yet.</p>
        ) : (
          <div className="reflection-history">
            {reflections.map((item) => (
              <div key={item.id} className="reflection-card">
                <div className="reflection-card-head">
                  <span>
                    {item.weekLabel} • Rating {item.rating}/5
                  </span>
                  <button
                    type="button"
                    className="delete-btn"
                    title="Delete reflection"
                    onClick={() => onDeleteReflection(item.id)}
                  >
                    ×
                  </button>
                </div>
                <p>
                  <strong>Went well:</strong> {item.well}
                </p>
                {item.blocker && (
                  <p>
                    <strong>In the way:</strong> {item.blocker}
                  </p>
                )}
                <p>
                  <strong>Next week:</strong> {item.next}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
