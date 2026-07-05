/* ════════════════════════════════════════════════════════════
   TASKLINE — React Frontend
   No build step: compiled in-browser via Babel standalone.
   Talks to the Flask REST API at /api/*
════════════════════════════════════════════════════════════ */
const { useState, useEffect, useCallback } = React;

const API = "";

// ── Small inline icon set (no icon library dependency) ───────
const Icon = {
  check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  ),
  edit: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
    </svg>
  ),
  trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
    </svg>
  ),
};

function formatDate(d) {
  if (!d) return null;
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

// ════════════════════════════════════════════════════════════
function App() {
  const [tasks, setTasks]       = useState([]);
  const [stats, setStats]       = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [search, setSearch]     = useState("");
  const [showNewForm, setShowNewForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast]       = useState(null);

  const [form, setForm] = useState({
    title: "", description: "", category: "General", priority: "Medium", due_date: ""
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const loadTasks = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter) params.set("category", categoryFilter);
    if (priorityFilter) params.set("priority", priorityFilter);
    if (search) params.set("search", search);
    const res = await fetch(`${API}/api/tasks?${params}`);
    setTasks(await res.json());
  }, [statusFilter, categoryFilter, priorityFilter, search]);

  const loadStats = useCallback(async () => {
    const res = await fetch(`${API}/api/stats`);
    setStats(await res.json());
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => { loadStats(); }, [loadStats, tasks]);

  const resetForm = () => {
    setForm({ title: "", description: "", category: "General", priority: "Medium", due_date: "" });
    setShowNewForm(false);
    setEditingId(null);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) { showToast("A title is required."); return; }
    const payload = { ...form, due_date: form.due_date || null };

    if (editingId) {
      await fetch(`${API}/api/tasks/${editingId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      showToast("Entry updated.");
    } else {
      await fetch(`${API}/api/tasks`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      showToast("Added to the ledger.");
    }
    resetForm();
    loadTasks();
  };

  const handleToggle = async (id) => {
    await fetch(`${API}/api/tasks/${id}/toggle`, { method: "PATCH" });
    loadTasks();
  };

  const handleDelete = async (id, title) => {
    if (!confirm(`Remove "${title}" from the ledger?`)) return;
    await fetch(`${API}/api/tasks/${id}`, { method: "DELETE" });
    showToast("Entry removed.");
    loadTasks();
  };

  const startEdit = (t) => {
    setForm({
      title: t.title, description: t.description || "",
      category: t.category, priority: t.priority, due_date: t.due_date || ""
    });
    setEditingId(t.id);
    setShowNewForm(true);
  };

  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="app">
      <Sidebar
        stats={stats}
        statusFilter={statusFilter} setStatusFilter={setStatusFilter}
        categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
      />

      <main className="main">
        <div className="main-header">
          <h1>Today's Ledger</h1>
          <span className="date-today">{todayLabel}</span>
        </div>

        <div className="toolbar">
          <input
            className="search-input"
            placeholder="Search entries…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="priority-select" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
          <button className="btn-new" onClick={() => { resetForm(); setShowNewForm(true); }}>
            + New entry
          </button>
        </div>

        {showNewForm && (
          <TaskForm form={form} setForm={setForm} onSave={handleSubmit} onCancel={resetForm} isEditing={!!editingId} />
        )}

        <div className="ledger">
          {tasks.length === 0 ? (
            <div className="empty-ledger">
              <span className="big">The ledger is clear.</span>
              Nothing matches these filters — add an entry or adjust your search.
            </div>
          ) : (
            tasks.map(t => (
              <TaskRow key={t.id} task={t} onToggle={handleToggle} onEdit={startEdit} onDelete={handleDelete} />
            ))
          )}
        </div>
      </main>

      <div className={`toast ${toast ? "" : "hidden"}`}>{toast}</div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
function Sidebar({ stats, statusFilter, setStatusFilter, categoryFilter, setCategoryFilter }) {
  if (!stats) return <aside className="sidebar"></aside>;
  const rate = stats.completion_rate;

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="mark">Taskline<span className="dot">.</span></div>
        <div className="tag">A daily ledger</div>
      </div>

      <div className="tally">
        <div className={`tally-row ${statusFilter === "all" ? "active-filter" : ""}`} onClick={() => setStatusFilter("all")}>
          <span className="tally-label">All entries</span>
          <span className="tally-num">{stats.total}</span>
        </div>
        <div className={`tally-row ${statusFilter === "active" ? "active-filter" : ""}`} onClick={() => setStatusFilter("active")}>
          <span className="tally-label">Open</span>
          <span className="tally-num amber">{stats.active}</span>
        </div>
        <div className={`tally-row ${statusFilter === "completed" ? "active-filter" : ""}`} onClick={() => setStatusFilter("completed")}>
          <span className="tally-label">Closed</span>
          <span className="tally-num sage">{stats.completed}</span>
        </div>
        <div className={`tally-row ${statusFilter === "overdue" ? "active-filter" : ""}`} onClick={() => setStatusFilter("overdue")}>
          <span className="tally-label">Overdue</span>
          <span className="tally-num rose">{stats.overdue}</span>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-label"><span>Closed this period</span><span>{rate}%</span></div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${rate}%` }}></div></div>
      </div>

      <div className="category-block">
        <div className="block-title">By category</div>
        {stats.by_category.map(c => (
          <div
            key={c.category}
            className={`cat-chip ${categoryFilter === c.category ? "active" : ""}`}
            onClick={() => setCategoryFilter(categoryFilter === c.category ? "" : c.category)}
          >
            <span>{c.category}</span>
            <span>{c.count}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">Built by Rijan — React + Flask</div>
    </aside>
  );
}

// ════════════════════════════════════════════════════════════
function TaskForm({ form, setForm, onSave, onCancel, isEditing }) {
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  return (
    <div className="new-task-line">
      <input
        type="text" placeholder="What needs to be done?"
        value={form.title} onChange={e => set("title", e.target.value)} autoFocus
      />
      <textarea
        placeholder="Add a note (optional)"
        value={form.description} onChange={e => set("description", e.target.value)}
      />
      <div className="new-task-row">
        <select value={form.category} onChange={e => set("category", e.target.value)}>
          {["General","Academic","Portfolio","Job Search","Learning","Personal"].map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={form.priority} onChange={e => set("priority", e.target.value)}>
          <option>Low</option><option>Medium</option><option>High</option>
        </select>
        <input type="date" value={form.due_date || ""} min={todayISO()} onChange={e => set("due_date", e.target.value)} />
        <div className="new-task-actions">
          <button className="btn-cancel" onClick={onCancel}>Cancel</button>
          <button className="btn-save" onClick={onSave}>{isEditing ? "Update entry" : "Add to ledger"}</button>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
function TaskRow({ task, onToggle, onEdit, onDelete }) {
  return (
    <div className={`task-row ${task.completed ? "completed" : ""}`}>
      <div className={`priority-tab ${task.priority}`}></div>
      <div className={`stamp ${task.completed ? "done" : ""}`} onClick={() => onToggle(task.id)}>
        <Icon.check />
      </div>
      <div className="task-body">
        <div className="task-title-row">
          <span className="task-title">{task.title}</span>
        </div>
        {task.description && <div className="task-desc">{task.description}</div>}
        <div className="task-meta">
          <span className="meta-pill category">{task.category}</span>
          <span className={`meta-pill ${task.priority}`}>{task.priority}</span>
          {task.is_overdue && <span className="meta-pill overdue">Overdue</span>}
          {task.due_date && <span className="meta-date">Due {formatDate(task.due_date)}</span>}
        </div>
      </div>
      <div className="task-actions">
        <button className="icon-btn" onClick={() => onEdit(task)}><Icon.edit /></button>
        <button className="icon-btn delete" onClick={() => onDelete(task.id, task.title)}><Icon.trash /></button>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
