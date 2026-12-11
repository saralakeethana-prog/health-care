import React from "react";

export default function Header({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  onExport,
  onImport,
}) {
  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-dot" aria-hidden="true" />
        <div>
          <h1>Cadence</h1>
          <p className="subtitle">{todayFormatted}</p>
        </div>
      </div>

      <nav className="tabs" role="tablist" aria-label="Main sections">
        {[
          { id: "today", label: "Today" },
          { id: "streaks", label: "Streaks" },
          { id: "reflect", label: "Reflect" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn"
          title="Export JSON backup"
          onClick={onExport}
        >
          Export
        </button>
        <label className="icon-btn file-label" title="Import JSON backup">
          Import
          <input
            type="file"
            accept="application/json"
            hidden
            onChange={onImport}
          />
        </label>
        <button
          type="button"
          className="icon-btn"
          title="Toggle light/dark mode"
          aria-label="Toggle theme"
          onClick={onToggleTheme}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>
    </header>
  );
}
