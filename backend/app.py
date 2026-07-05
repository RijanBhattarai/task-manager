"""
================================================================
  Taskline — Task Manager Backend
  Author  : Rijan
  Stack   : Python Flask + SQLite
  Purpose : REST API for tasks, categories, and stats
================================================================
"""

from flask import Flask, jsonify, request, send_from_directory
import sqlite3, os
from datetime import datetime, date

app = Flask(__name__, static_folder="../frontend", static_url_path="")

DB_PATH = os.path.join(os.path.dirname(__file__), "tasks.db")


# ── Database Helpers ───────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_db()
    cur  = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL,
            description TEXT,
            category    TEXT    NOT NULL DEFAULT 'General',
            priority    TEXT    NOT NULL DEFAULT 'Medium'
                        CHECK (priority IN ('Low','Medium','High')),
            due_date    TEXT,
            completed   INTEGER NOT NULL DEFAULT 0,
            created_at  TEXT    DEFAULT (datetime('now')),
            updated_at  TEXT    DEFAULT (datetime('now'))
        )
    """)

    if cur.execute("SELECT COUNT(*) FROM tasks").fetchone()[0] == 0:
        sample = [
            ("Finish CET324 cybersecurity report", "Write 750+ word sections with Harvard references", "Academic", "High",   "2026-06-25", 0),
            ("Push climate analytics repo to GitHub", "Add README, push all charts and CSVs",            "Portfolio", "Medium", "2026-06-22", 1),
            ("Apply to 5 Data Analyst roles",          "Tailor resume per job description",               "Job Search","High",   "2026-06-21", 0),
            ("Prepare Dlytica Day 12 LinkedIn post",   "Bullet points + reflection in usual format",      "Learning",  "Medium", "2026-06-23", 0),
            ("Review PostgreSQL trigger logic",        "Double check stock reduction trigger edge cases", "Academic",  "Low",    "2026-06-27", 0),
            ("Buy groceries",                          "Milk, rice, vegetables",                          "Personal",  "Low",    "2026-06-21", 1),
            ("Mock interview practice",                "Practice SQL and Python interview questions",     "Job Search","High",   "2026-06-24", 0),
            ("Update GitHub profile README",           "Add all 5 portfolio projects with links",         "Portfolio", "Medium", "2026-06-26", 0),
        ]
        cur.executemany("""
            INSERT INTO tasks (title, description, category, priority, due_date, completed)
            VALUES (?,?,?,?,?,?)
        """, sample)

    conn.commit()
    conn.close()
    print("  Database initialised.")


def task_to_dict(row):
    d = dict(row)
    d["completed"] = bool(d["completed"])
    # Compute overdue flag (not completed + due date in the past)
    d["is_overdue"] = False
    if d["due_date"] and not d["completed"]:
        try:
            d["is_overdue"] = datetime.strptime(d["due_date"], "%Y-%m-%d").date() < date.today()
        except ValueError:
            pass
    return d


# ══════════════════════════════════════════════════════════════
# STATIC FRONTEND
# ══════════════════════════════════════════════════════════════
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


# ══════════════════════════════════════════════════════════════
# TASK ENDPOINTS
# ══════════════════════════════════════════════════════════════
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    conn = get_db()
    status   = request.args.get("status", "")     # all | active | completed | overdue
    category = request.args.get("category", "")
    priority = request.args.get("priority", "")
    search   = request.args.get("search", "").strip()

    query  = "SELECT * FROM tasks WHERE 1=1"
    params = []
    if category:
        query += " AND category = ?"; params.append(category)
    if priority:
        query += " AND priority = ?"; params.append(priority)
    if search:
        query += " AND (title LIKE ? OR description LIKE ?)"
        params += [f"%{search}%", f"%{search}%"]
    query += " ORDER BY completed ASC, due_date ASC"

    rows  = conn.execute(query, params).fetchall()
    conn.close()
    tasks = [task_to_dict(r) for r in rows]

    if status == "active":
        tasks = [t for t in tasks if not t["completed"]]
    elif status == "completed":
        tasks = [t for t in tasks if t["completed"]]
    elif status == "overdue":
        tasks = [t for t in tasks if t["is_overdue"]]

    return jsonify(tasks)


@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json()
    if not data.get("title"):
        return jsonify({"error": "Title is required"}), 400

    conn = get_db()
    cur  = conn.execute("""
        INSERT INTO tasks (title, description, category, priority, due_date, completed)
        VALUES (?,?,?,?,?,0)
    """, (
        data["title"].strip(),
        data.get("description", "").strip(),
        data.get("category", "General").strip() or "General",
        data.get("priority", "Medium"),
        data.get("due_date") or None,
    ))
    conn.commit()
    new_id = cur.lastrowid
    row    = conn.execute("SELECT * FROM tasks WHERE id=?", (new_id,)).fetchone()
    conn.close()
    return jsonify(task_to_dict(row)), 201


@app.route("/api/tasks/<int:tid>", methods=["PUT"])
def update_task(tid):
    data = request.get_json()
    conn = get_db()
    row  = conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    conn.execute("""
        UPDATE tasks
        SET title=?, description=?, category=?, priority=?, due_date=?, updated_at=datetime('now')
        WHERE id=?
    """, (
        data.get("title", row["title"]),
        data.get("description", row["description"]),
        data.get("category", row["category"]),
        data.get("priority", row["priority"]),
        data.get("due_date", row["due_date"]),
        tid
    ))
    conn.commit()
    updated = conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    conn.close()
    return jsonify(task_to_dict(updated))


@app.route("/api/tasks/<int:tid>/toggle", methods=["PATCH"])
def toggle_task(tid):
    conn = get_db()
    row  = conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Task not found"}), 404
    new_status = 0 if row["completed"] else 1
    conn.execute("UPDATE tasks SET completed=?, updated_at=datetime('now') WHERE id=?", (new_status, tid))
    conn.commit()
    updated = conn.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    conn.close()
    return jsonify(task_to_dict(updated))


@app.route("/api/tasks/<int:tid>", methods=["DELETE"])
def delete_task(tid):
    conn = get_db()
    row  = conn.execute("SELECT id FROM tasks WHERE id=?", (tid,)).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Task not found"}), 404
    conn.execute("DELETE FROM tasks WHERE id=?", (tid,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Task deleted"})


# ══════════════════════════════════════════════════════════════
# STATS ENDPOINT
# ══════════════════════════════════════════════════════════════
@app.route("/api/stats", methods=["GET"])
def get_stats():
    conn  = get_db()
    rows  = conn.execute("SELECT * FROM tasks").fetchall()
    conn.close()
    tasks = [task_to_dict(r) for r in rows]

    total     = len(tasks)
    completed = sum(1 for t in tasks if t["completed"])
    active    = total - completed
    overdue   = sum(1 for t in tasks if t["is_overdue"])

    by_category = {}
    by_priority = {"Low": 0, "Medium": 0, "High": 0}
    for t in tasks:
        by_category[t["category"]] = by_category.get(t["category"], 0) + 1
        by_priority[t["priority"]] = by_priority.get(t["priority"], 0) + 1

    return jsonify({
        "total": total,
        "completed": completed,
        "active": active,
        "overdue": overdue,
        "completion_rate": round((completed / total * 100), 1) if total else 0,
        "by_category": [{"category": k, "count": v} for k, v in sorted(by_category.items(), key=lambda x: -x[1])],
        "by_priority": by_priority,
    })


@app.route("/api/categories", methods=["GET"])
def get_categories():
    conn = get_db()
    rows = conn.execute("SELECT DISTINCT category FROM tasks ORDER BY category").fetchall()
    conn.close()
    return jsonify([r["category"] for r in rows])


# ══════════════════════════════════════════════════════════════
if __name__ == "__main__":
    init_db()
    print("  Taskline running at http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
