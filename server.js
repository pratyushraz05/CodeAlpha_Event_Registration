const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const app = express();
const PORT = process.env.PORT || 3001;

// ---------------- Database (SQLite) ----------------
const db = new DatabaseSync(path.join(__dirname, "events.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    event_date TEXT NOT NULL,
    capacity INTEGER DEFAULT 100,
    organizer_email TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    user_name TEXT NOT NULL,
    user_email TEXT NOT NULL,
    user_phone TEXT,
    status TEXT DEFAULT 'confirmed',
    registered_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (event_id) REFERENCES events(id)
  );
`);

const stmts = {
  listEvents: db.prepare("SELECT * FROM events ORDER BY event_date ASC"),
  getEvent: db.prepare("SELECT * FROM events WHERE id = ?"),
  insertEvent: db.prepare(
    "INSERT INTO events (title, description, location, event_date, capacity, organizer_email) VALUES (?, ?, ?, ?, ?, ?)"
  ),
  countReg: db.prepare("SELECT COUNT(*) AS n FROM registrations WHERE event_id = ?"),
  insertReg: db.prepare(
    "INSERT INTO registrations (event_id, user_name, user_email, user_phone) VALUES (?, ?, ?, ?)"
  ),
  myRegs: db.prepare(
    "SELECT r.id, r.status, r.registered_at, e.title, e.event_date FROM registrations r JOIN events e ON e.id = r.event_id WHERE r.user_email = ? ORDER BY r.id DESC"
  ),
  cancelReg: db.prepare("UPDATE registrations SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'"),
  getReg: db.prepare("SELECT * FROM registrations WHERE id = ?"),
};

// Seed sample events on first run (when DB is empty)
if (stmts.listEvents.all().length === 0) {
  const n = stmts.listEvents.all().length;
  if (n === 0) {
    const seed = [
      ["AI & Machine Learning Bootcamp", "Two-day hands-on ML bootcamp.", "CodeAlpha Hall", "2026-03-14", 50, "organizer1@codealpha.tech"],
      ["Full-Stack Developer Workshop", "Build a full-stack app in one day.", "Online", "2026-04-02", 100, "organizer2@codealpha.tech"],
      ["DevOps Meetup", "Kubernetes, CI/CD and cloud talk.", "Tech Park, Mumbai", "2026-04-20", 80, "organizer3@codealpha.tech"],
    ];
    const ins = db.prepare("INSERT INTO events (title, description, location, event_date, capacity, organizer_email) VALUES (?, ?, ?, ?, ?, ?)");
    for (const s of seed) ins.run(...s);
    console.log("Seeded 3 sample events");
  }
}

// ---------------- Middleware ----------------
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------------- Simple organizer auth (token) ----------------
// In a real system this would be proper auth/JWT. This is a lightweight
// API-key style check so organizers can create events.
const ORGANIZER_KEY = process.env.ORGANIZER_KEY || "codealpha-organizer-secret";

function requireOrganizer(req, res, next) {
  const key = req.header("x-organizer-key");
  if (key !== ORGANIZER_KEY) {
    return res.status(401).json({ error: "Unauthorized: valid organizer key required" });
  }
  next();
}

// ---------------- Event Routes ----------------
app.get("/api/events", (req, res) => {
  const rows = stmts.listEvents.all();
  rows.forEach((e) => {
    e.registrations = stmts.countReg.get(e.id).n;
  });
  res.json(rows);
});

app.get("/api/events/:id", (req, res) => {
  const e = stmts.getEvent.get(req.params.id);
  if (!e) return res.status(404).json({ error: "Event not found" });
  e.registrations = stmts.countReg.get(e.id).n;
  res.json(e);
});

app.post("/api/events", requireOrganizer, (req, res) => {
  const { title, description, location, event_date, capacity, organizer_email } = req.body || {};
  if (!title || !event_date || !organizer_email) {
    return res.status(400).json({ error: "title, event_date and organizer_email are required" });
  }
  const info = stmts.insertEvent.run(
    title,
    description || "",
    location || "",
    event_date,
    capacity || 100,
    organizer_email
  );
  res.status(201).json(stmts.getEvent.get(info.lastInsertRowid));
});

// ---------------- Registration Routes ----------------
app.post("/api/registrations", (req, res) => {
  const { event_id, user_name, user_email, user_phone } = req.body || {};
  if (!event_id || !user_name || !user_email) {
    return res.status(400).json({ error: "event_id, user_name and user_email are required" });
  }
  const event = stmts.getEvent.get(event_id);
  if (!event) return res.status(404).json({ error: "Event not found" });
  const { n } = stmts.countReg.get(event_id);
  if (n >= event.capacity) {
    return res.status(400).json({ error: "Event is full" });
  }
  const info = stmts.insertReg.run(event_id, user_name, user_email, user_phone || "");
  res.status(201).json({ id: info.lastInsertRowid, status: "confirmed", event_title: event.title });
});

app.get("/api/registrations", (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: "query param 'email' is required" });
  res.json(stmts.myRegs.all(email));
});

app.delete("/api/registrations/:id", (req, res) => {
  const info = stmts.cancelReg.run(req.params.id);
  if (info.changes === 0) {
    return res.status(400).json({ error: "Registration not found or already cancelled" });
  }
  res.json({ id: Number(req.params.id), status: "cancelled" });
});

app.get("/api/registrations/:id", (req, res) => {
  const r = stmts.getReg.get(req.params.id);
  if (!r) return res.status(404).json({ error: "Registration not found" });
  res.json(r);
});

app.listen(PORT, () => {
  console.log(`[Task 2] Event Registration System running at http://localhost:${PORT}`);
});
