import "dotenv/config";
import express from "express";
import cors from "cors";
import { getFullState, replaceFullState, setTheme } from "./models/db.js";
import habitsRouter from "./routes/habits.js";
import focusRouter from "./routes/focus.js";
import reflectionsRouter from "./routes/reflections.js";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: "sqlite" });
});

app.get("/api/state", (_req, res) => {
  res.json(getFullState());
});

app.patch("/api/theme", (req, res) => {
  const theme = setTheme(req.body?.theme);
  res.json({ theme });
});

app.post("/api/import", (req, res) => {
  const payload = req.body;
  if (
    !payload ||
    !Array.isArray(payload.habits) ||
    !Array.isArray(payload.focusSessions) ||
    !Array.isArray(payload.reflections)
  ) {
    return res.status(400).json({ error: "Invalid backup format" });
  }
  const updated = replaceFullState(payload);
  res.json(updated);
});

app.use("/api/habits", habitsRouter);
app.use("/api/focus", focusRouter);
app.use("/api/reflections", reflectionsRouter);

app.listen(PORT, () => {
  console.log(`Cadence backend listening on http://localhost:${PORT} (SQLite ready)`);
});
