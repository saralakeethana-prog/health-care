import { Router } from "express";
import crypto from "node:crypto";
import { db, getHabitsWithDates } from "../models/db.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getHabitsWithDates());
});

router.post("/", (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) {
    return res.status(400).json({ error: "Habit name is required" });
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare("INSERT INTO habits (id, name, created_at) VALUES (?, ?, ?)").run(
    id,
    name,
    createdAt
  );

  res.status(201).json({
    id,
    name,
    completedDates: [],
    createdAt,
  });
});

router.post("/:id/toggle", (req, res) => {
  const { id } = req.params;
  const date = String(req.body?.date || "").trim();
  if (!date) {
    return res.status(400).json({ error: "Date is required" });
  }

  const habit = db.prepare("SELECT id, name, created_at FROM habits WHERE id = ?").get(id);
  if (!habit) {
    return res.status(404).json({ error: "Habit not found" });
  }

  const existing = db
    .prepare("SELECT 1 FROM habit_completions WHERE habit_id = ? AND date = ?")
    .get(id, date);

  if (existing) {
    db.prepare("DELETE FROM habit_completions WHERE habit_id = ? AND date = ?").run(id, date);
  } else {
    db.prepare("INSERT INTO habit_completions (habit_id, date) VALUES (?, ?)").run(id, date);
  }

  const completedDates = db
    .prepare("SELECT date FROM habit_completions WHERE habit_id = ? ORDER BY date ASC")
    .all(id)
    .map((r) => r.date);

  res.json({
    id: habit.id,
    name: habit.name,
    completedDates,
    createdAt: habit.created_at,
  });
});

router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const result = db.prepare("DELETE FROM habits WHERE id = ?").run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Habit not found" });
  }
  res.json({ deleted: true, id });
});

export default router;
