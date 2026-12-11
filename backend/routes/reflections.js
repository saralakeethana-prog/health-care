import { Router } from "express";
import { db, getReflections } from "../models/db.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getReflections());
});

router.post("/", (req, res) => {
  const weekLabel = String(req.body?.weekLabel || "").trim();
  const savedAt = String(req.body?.savedAt || "").trim();
  const well = String(req.body?.well || "").trim();
  const blocker = String(req.body?.blocker || "").trim();
  const next = String(req.body?.next || "").trim();
  const rating = Number(req.body?.rating) || 4;

  if (!weekLabel || !savedAt) {
    return res.status(400).json({ error: "weekLabel and savedAt are required" });
  }

  const info = db
    .prepare(
      "INSERT INTO reflections (week_label, saved_at, well, blocker, next, rating) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(weekLabel, savedAt, well, blocker, next, rating);

  res.status(201).json({
    id: Number(info.lastInsertRowid),
    weekLabel,
    savedAt,
    well,
    blocker,
    next,
    rating,
  });
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare("DELETE FROM reflections WHERE id = ?").run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Reflection not found" });
  }
  res.json({ deleted: true, id });
});

export default router;
