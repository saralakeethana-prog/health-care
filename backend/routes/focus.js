import { Router } from "express";
import { db, getFocusSessions } from "../models/db.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getFocusSessions());
});

router.post("/", (req, res) => {
  const minutes = Number(req.body?.minutes);
  const date = String(req.body?.date || "").trim();
  const mode = String(req.body?.mode || "Focus").trim();
  const label = String(req.body?.label || "").trim();
  const finishedAt = String(req.body?.finishedAt || "").trim();

  if (!date || !Number.isFinite(minutes) || minutes <= 0) {
    return res.status(400).json({ error: "Valid date and positive minutes are required" });
  }

  const info = db
    .prepare(
      "INSERT INTO focus_sessions (date, minutes, mode, label, finished_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(date, minutes, mode, label, finishedAt);

  res.status(201).json({
    id: Number(info.lastInsertRowid),
    date,
    minutes,
    mode,
    label,
    finishedAt,
  });
});

export default router;
