# 📒 Taskline — A Daily Ledger for Tasks

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-2.3-black?logo=flask)
![SQLite](https://img.shields.io/badge/SQLite-3-blue?logo=sqlite)
![Status](https://img.shields.io/badge/Status-Complete-brightgreen)

A full-stack task manager built with **React** (frontend) and **Python Flask** (REST API backend), styled with a distinctive ledger/journal aesthetic instead of a generic to-do list look.

---

## 📋 Table of Contents
- [Concept](#concept)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Why No Build Step](#why-no-build-step)
- [Skills Demonstrated](#skills-demonstrated)

---

## Concept

Instead of a generic checklist UI, Taskline is designed as a **daily ledger** — tasks appear as ledger line items with a coloured priority tab, a circular "stamp" checkbox that visually seals shut when completed, and a sidebar styled as a tally sheet showing running totals. The visual language (ink background, parchment text, serif headers, monospace metadata) is built around the idea of a productivity journal rather than a SaaS dashboard template.

---

## Features

- **Ledger-style task list** — priority colour tab, stamp checkbox, strikethrough on completion
- **Inline "new entry" form** — slides open like adding a new ledger line, no modal popup
- **Live search** across title and description
- **Filter by status** — All / Open / Closed / Overdue (sidebar tally, click to filter)
- **Filter by category** — sidebar breakdown with live counts
- **Filter by priority** — dropdown in toolbar
- **Edit and delete** tasks inline
- **Completion rate progress bar** updates live in the sidebar
- **Overdue detection** — automatically flags tasks past their due date
- **Toast notifications** for every action

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 (via CDN, compiled in-browser with Babel standalone) |
| **Backend** | Python Flask — REST API |
| **Database** | SQLite (auto-created with sample data) |
| **Styling** | Hand-written CSS with custom properties, Google Fonts (Fraunces, Inter, IBM Plex Mono) |

---

## Project Structure

```
task-manager/
│
├── backend/
│   ├── app.py            Flask REST API + DB init + all routes
│   └── tasks.db           SQLite database (auto-created on first run)
│
├── frontend/
│   ├── index.html         Entry point — loads React + Babel from CDN
│   ├── app.js              All React components (JSX, compiled in-browser)
│   └── style.css           Full ledger-themed stylesheet
│
├── requirements.txt        Python dependencies
└── README.md                This file
```

---

## Getting Started

### Prerequisites
- Python 3.10+
- Internet connection (for the React/Babel CDN scripts and Google Fonts)

### Installation & Run

```bash
# 1. Clone the repository
git clone https://github.com/RijanBhattarai/taskline.git
cd taskline

# 2. Install Flask
pip install -r requirements.txt

# 3. Run the Flask server (it also serves the React frontend)
python backend/app.py

# 4. Open in browser
# http://127.0.0.1:5000
```

The database is created automatically with 8 sample tasks on first run.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List tasks — supports `?status=`, `?category=`, `?priority=`, `?search=` |
| POST | `/api/tasks` | Create a new task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/toggle` | Toggle completed status |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/stats` | Dashboard stats — totals, completion rate, breakdown by category/priority |
| GET | `/api/categories` | List distinct categories in use |

---

## Why No Build Step

This project intentionally skips Webpack/Vite/`npm install` in favour of loading React and Babel Standalone directly from a CDN inside `index.html`. This means:

- **Zero `node_modules`** — nothing to install on the frontend
- **Works immediately** after `pip install flask` — no separate frontend build process
- **Still genuine React** — JSX components, hooks (`useState`, `useEffect`, `useCallback`), and component composition, just compiled in the browser instead of ahead of time

For a production app you'd switch to Vite + a proper build pipeline, but for a portfolio piece this keeps setup friction at zero while still demonstrating real React patterns.

---

## Skills Demonstrated

- **React Fundamentals** — functional components, hooks (`useState`, `useEffect`, `useCallback`), controlled forms, conditional rendering, lifting state up
- **REST API Design** — Flask routes with proper HTTP methods (GET/POST/PUT/PATCH/DELETE) and status codes
- **SQLite** — schema design, parameterised queries, computed fields (overdue detection)
- **Full Stack Integration** — React frontend consuming a Flask JSON API via `fetch`
- **CSS Design Systems** — custom properties, a cohesive non-default visual identity, responsive layout
- **State Management** — filters, search, and CRUD operations all kept in sync across components

---

## Author

**Rijan**  
IT Officer & Computer Systems Engineering Student  
📍 Kathmandu, Nepal  
🔗 [GitHub](https://github.com/RijanBhattarai)
