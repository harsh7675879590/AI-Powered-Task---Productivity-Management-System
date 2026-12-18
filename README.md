<div align="center">

# AI-Powered Task & Productivity Manager

**A full-stack MERN productivity platform for managing daily tasks, tracking completion analytics, and accelerating workflows with AI-generated descriptions, step breakdowns, and focus recommendations.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Gemini AI](https://img.shields.io/badge/AI-Gemini%20%2B%20Mock%20Fallback-4F46E5?style=flat-square&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Tests](https://img.shields.io/badge/API%20Tests-12%2F12%20Passing-16A34A?style=flat-square)](#-testing--verification)

**[Live Frontend (Vercel)](https://ai-task-productivity-manager.vercel.app)** · **[Live API Health Check](https://ai-task-productivity-manager-api.vercel.app/api/health)** · **[API Reference](#-api-documentation)** · **[Screenshots](#-screenshots)**

</div>

---

## Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Application Flow Diagrams](#-application-flow-diagrams)
- [Database Schema & ER Diagram](#-database-schema--er-diagram)
- [Project Structure](#-project-structure)
- [Tech Stack & Engineering Decisions](#-tech-stack--engineering-decisions)
- [Getting Started (Local Development)](#-getting-started-local-development)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [Testing & Verification](#-testing--verification)
- [Deployment](#-deployment)
- [Screenshots](#-screenshots)
- [AI Tools & APIs Used](#-ai-tools--apis-used)
- [Independent Implementation Confirmation](#-independent-implementation-confirmation)

---

## Overview

**AI-Powered Task & Productivity Manager** is designed to solve daily execution friction by combining structured task management with practical AI assistance in a single responsive workspace. Users can organize tasks across Grid and Kanban Board views, track real-time completion metrics, filter by priority or overdue status, and use AI to turn vague task titles into clear descriptions and actionable checklists.

---

## Key Features

- **Authentication & Data Isolation:** Secure user registration and login powered by `bcryptjs` (cost factor `12`) and stateless JWT Bearer tokens, with automatic 401 session-expiry handling on the client.
- **Complete Task Lifecycle:** Create, read, update, and delete tasks with `priority` (`low`, `medium`, `high`), `status` (`todo`, `in-progress`, `done`), `category`, `deadline`, and interactive embedded `subtasks`.
- **Dual Workspace Views:** Switch seamlessly between a responsive **Grid View** and a 3-column **Kanban Board View** (`To do`, `In progress`, `Done`).
- **Search, Filtering & Sorting:** Debounced (`400ms`) keyword search across title, description, and category; clickable KPI filters; status pill tabs (including `Overdue`); priority/category dropdowns; and sorting (`newest`, `oldest`, `deadline`, `priority`).
- **Live Analytics & Progress Tracking:** Real-time KPI cards (`Total tasks`, `To do`, `In progress`, `Completed`, `Overdue`) paired with a completion progress bar.
- **AI Productivity Assistant:**
  - **Dashboard Focus Insights (`GET /api/ai/suggestions`):** Evaluates active tasks, deadlines, and priorities to surface top focus items and productivity tips.
  - **AI Description Writer (`POST /api/ai/describe`):** Drafts structured task descriptions from title and category context.
  - **AI Task Breakdown (`POST /api/ai/breakdown`):** Generates 4–6 concrete, actionable steps that can be accepted individually or in bulk.
  - **Resilient Mock AI Fallback:** Runs out of the box when `AI_API_KEY` is omitted, returning clearly labeled (`source: "mock"`) domain-aware outputs.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + Vite)"]
        UI["Pages: Login / Register / Dashboard"]
        CTX["AuthContext + ProtectedRoute"]
        HOOKS["useTasks + useDebounce (400ms)"]
        AXIOS["Axios Client (JWT + 401 Interceptor)"]
        UI --> CTX
        UI --> HOOKS
        HOOKS --> AXIOS
        CTX --> AXIOS
    end

    subgraph Server["Backend REST API (Node.js + Express)"]
        MW["Security & Validation<br/>(Helmet, CORS, Rate Limit, express-validator, JWT protect)"]
        CTRL["Controllers<br/>(authController, taskController, aiController)"]
        SVC["AI Service Layer<br/>(aiService.js: 15s timeout + fallback)"]
        ERR["Centralized Error Handler<br/>(ApiError, 11000, CastError)"]
        MW --> CTRL
        CTRL --> SVC
        CTRL --> ERR
    end

    subgraph Data["Persistence & External AI"]
        DB[("MongoDB<br/>(User & Task Collections)")]
        GEMINI["Google Gemini REST API<br/>(gemini-2.0-flash)"]
        MOCK["Deterministic Mock AI<br/>(when AI_API_KEY is unset)"]
    end

    AXIOS -- "HTTPS / JSON (Bearer JWT)" --> MW
    CTRL -- "Mongoose (user-scoped queries)" --> DB
    SVC -- "AI_API_KEY present" --> GEMINI
    SVC -- "No key configured" --> MOCK
```

---

## Application Flow Diagrams

### 1. Authentication & User-Scoped Task Access Flow

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React SPA
    participant API as Express API
    participant DB as MongoDB

    U->>FE: Submit Login / Register form
    FE->>API: POST /api/auth/login (or /register)
    API->>DB: Verify credentials / hash password (bcrypt x12)
    DB-->>API: User document
    API-->>FE: 200/201 { token (JWT), user }
    FE->>FE: Store JWT in localStorage & update AuthContext

    U->>FE: Open Dashboard (/)
    FE->>API: GET /api/tasks + GET /api/tasks/stats (Bearer JWT)
    API->>API: protect middleware verifies JWT & sets req.user
    API->>DB: Query Task.find({ user: req.user._id, ... })
    DB-->>API: User-isolated tasks & counts
    API-->>FE: 200 { count, tasks, categories } & stats
```

### 2. AI Task Assistance & Fallback Flow

```mermaid
flowchart TD
    A["User triggers AI action<br/>(Describe / Breakdown / Suggestions)"] --> B["POST /api/ai/* or GET /api/ai/suggestions<br/>(JWT protected + rate-limited)"]
    B --> C{"express-validator<br/>checks input"}
    C -- "Invalid" --> D["400 Validation Error<br/>{ message, errors[] }"]
    C -- "Valid" --> E{"Is AI_API_KEY<br/>configured on server?"}
    E -- "Yes" --> F["Call Gemini REST API<br/>(15s AbortController timeout, JSON mode)"]
    F -- "200 Valid JSON" --> G["Return response<br/>(source: 'gemini')"]
    F -- "401/403/5xx/Timeout" --> H["ApiError (502/504)<br/>Friendly UI fallback alert"]
    E -- "No" --> I["Run Mock AI Service<br/>(Topic-aware deterministic output)"]
    I --> J["Return response<br/>(source: 'mock')"]
```

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    USER ||--o{ TASK : owns
    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "select: false (bcrypt hash)"
        date createdAt
        date updatedAt
    }
    TASK {
        ObjectId _id PK
        ObjectId user FK "Indexed ref -> User._id"
        string title
        string description
        string priority "low | medium | high"
        string status "todo | in-progress | done"
        string category
        date deadline
        array subtasks "Embedded [{ _id, title, completed }]"
        boolean aiGenerated
        date createdAt
        date updatedAt
    }
```

- **Schema Relationship:** `User` to `Task` is **1-to-Many** via `Task.user` (`ObjectId` referencing `User`), indexed in a compound index `{ user: 1, status: 1, deadline: 1 }` for fast dashboard filtering and overdue queries.
- **Embedded Subtasks:** `subtasks` are embedded inside `Task` because checklist steps have no standalone lifecycle outside their parent task and are always loaded/updated together.

---

## Project Structure

```text
AI-Powered Task & Productivity Management System/
├── client/                          # React + Vite frontend
│   ├── src/
│   │   ├── api/client.js            # Axios instance, JWT request & 401 response interceptors
│   │   ├── components/              # Navbar, StatsCards, AISuggestionsPanel, FilterBar, TaskCard, TaskForm, etc.
│   │   ├── context/AuthContext.jsx  # Session hydration, login/register/logout, expiry listener
│   │   ├── hooks/                   # useTasks.js, useDebounce.js
│   │   ├── pages/                   # Login.jsx, Register.jsx, Dashboard.jsx
│   │   ├── App.jsx                  # Route definitions & ProtectedRoute guard
│   │   └── index.css                # Custom responsive CSS with design tokens
│   ├── .env.example
│   └── vercel.json                  # SPA rewrite rules
├── server/                          # Node.js + Express REST API
│   ├── api/index.js                 # Vercel serverless entrypoint with DB connection caching
│   ├── src/
│   │   ├── config/db.js             # Mongoose connection manager (cached for serverless)
│   │   ├── controllers/             # authController.js, taskController.js, aiController.js
│   │   ├── middleware/              # auth.js, validate.js, errorHandler.js
│   │   ├── models/                  # User.js, Task.js
│   │   ├── routes/                  # authRoutes.js, taskRoutes.js, aiRoutes.js
│   │   ├── services/aiService.js    # Gemini REST integration + Mock AI fallback
│   │   ├── utils/                   # ApiError.js, asyncHandler.js, seed.js
│   │   ├── app.js                   # Express app, Helmet, CORS, rate limiters, routes
│   │   └── server.js                # Local HTTP server bootstrap
│   ├── tests/api.test.js            # Node test runner + Supertest integration suite
│   ├── .env.example
│   └── vercel.json                  # Serverless API rewrite rules
├── docs/screenshots/                # Verified desktop & mobile UI screenshots
├── render.yaml                      # Render Web Service blueprint
├── package.json                     # Root convenience scripts
└── README.md
```

---

## Tech Stack & Engineering Decisions

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, React Router DOM 7, Axios, `lucide-react`, Custom CSS (CSS Variables) |
| **Backend** | Node.js (18+), Express 4, Mongoose 8, `express-validator`, `jsonwebtoken`, `bcryptjs` |
| **Security** | `helmet`, multi-origin `cors`, `express-rate-limit` (`/api/auth` & `/api/ai`), field allow-listing |
| **Database** | MongoDB (local MongoDB Server / Compass or MongoDB Atlas) |
| **AI Layer** | Google Gemini REST API (`gemini-2.0-flash`) + built-in Mock AI fallback |
| **Testing** | Node.js built-in `node --test` + Supertest |

### Key Technical Decisions

1. **JWT in `Authorization` Header:** Chosen for stateless REST simplicity across separate frontend and backend origins without cross-site cookie flags. *Trade-off:* `httpOnly` cookies paired with refresh tokens would further harden against XSS in a larger multi-service deployment.
2. **Service Layer Isolation for AI (`aiService.js`):** Controllers never know whether responses come from Gemini or Mock AI. The API key remains server-side only, outbound calls enforce a 15-second `AbortController` timeout, and every response returns `source` (`"gemini"` or `"mock"`).
3. **Strict User Scoping & Mass-Assignment Protection:** Every task query scopes by `{ user: req.user._id }` (returning `404` for unauthorized IDs without leaking existence), and `pick(req.body)` allow-lists writable fields.
4. **Route Ordering & Deterministic Sorting:** `/api/tasks/stats` is mounted before `/api/tasks/:id` so `"stats"` is never cast as an ObjectId. Deadline sorting maps missing deadlines to `Infinity` so undated tasks always appear last.
5. **Dual-Runtime Backend Compatibility:** `server/src/server.js` runs a standard long-lived Express server locally or on Render, while `server/api/index.js` + cached `connectDB()` supports Vercel serverless deployment cleanly.

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 18+** (verified on Node 24)
- **MongoDB** (local MongoDB Server / MongoDB Compass, or a MongoDB Atlas cluster)
- **Optional:** Google Gemini API key (free tier). Leave `AI_API_KEY` empty to use the built-in Mock AI service.

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/harsh7675879590/AI-Powered-Task---Productivity-Management-System.git
cd "AI-Powered Task & Productivity Management System"

npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment Files

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

In `server/.env`, set `MONGO_URI` (e.g. `mongodb://127.0.0.1:27017/ai_task_manager` for local MongoDB) and a strong `JWT_SECRET`.

### 3. Seed Sample Data & Start Both Servers

```bash
# Seed demo account (demo@taskmanager.ai / demo12345) and 6 sample tasks
npm run seed --prefix server

# Terminal 1 - Backend API (http://localhost:5000)
npm run dev --prefix server

# Terminal 2 - React Frontend (http://localhost:5173)
npm run dev --prefix client
```

---

## Environment Variables

### Backend (`server/.env.example`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Express server port |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Allowed CORS origin(s) (comma-separated supported) |
| `AI_API_KEY` | No | `""` | Google Gemini API key (empty enables Mock AI fallback) |
| `AI_MODEL` | No | `gemini-2.0-flash` | Gemini model identifier |

### Frontend (`client/.env.example`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes | `http://localhost:5000/api` | Base URL for backend REST API calls |

---

## API Documentation

Base URL: `http://localhost:5000/api` (Production: `https://ai-task-productivity-manager-api.vercel.app/api`)

| Method | Endpoint | Auth | Body / Query | Response |
|---|---|---|---|---|
| `GET` | `/health` | No | — | `200 { status: "ok", database, aiMode }` |
| `POST` | `/auth/register` | No | `{ name, email, password }` | `201 { token, user }` |
| `POST` | `/auth/login` | No | `{ email, password }` | `200 { token, user }` |
| `GET` | `/auth/me` | Yes | — | `200 { user }` |
| `GET` | `/tasks` | Yes | `?search=&status=&priority=&category=&overdue=&sort=` | `200 { count, tasks, categories }` |
| `GET` | `/tasks/stats` | Yes | — | `200 { total, todo, inProgress, done, overdue, completionRate }` |
| `POST` | `/tasks` | Yes | `{ title, description?, priority?, status?, category?, deadline?, subtasks?, aiGenerated? }` | `201 { task }` |
| `GET` | `/tasks/:id` | Yes | — | `200 { task }` or `404` |
| `PUT` | `/tasks/:id` | Yes | Any allowed task fields | `200 { task }` or `404` |
| `DELETE` | `/tasks/:id` | Yes | — | `200 { message }` or `404` |
| `POST` | `/ai/describe` | Yes | `{ title, category? }` | `200 { description, source }` |
| `POST` | `/ai/breakdown` | Yes | `{ title, description? }` | `200 { steps[], source }` |
| `GET` | `/ai/suggestions` | Yes | — | `200 { summary, focusTasks[], tips[], source }` |

### Example Error Response

```json
{
  "message": "Validation failed",
  "errors": [
    {
      "field": "password",
      "message": "Password must be at least 8 characters"
    }
  ]
}
```

---

## Testing & Verification

Run the automated backend integration test suite (`node --test` + Supertest) and frontend production build:

```bash
npm test --prefix server
npm run build --prefix client
```

**Test Coverage (12/12 passing):**
- Health check endpoint
- Registration validation, duplicate email `409`, invalid login `401`, protected `/api/auth/me`
- Task CRUD, strict cross-user data isolation (`404` on other user's ID), search/filter/overdue/sort queries, and `/api/tasks/stats`
- AI description, step breakdown, dashboard suggestions (mock fallback), and empty-title validation

---

## Deployment

- **Frontend (Vercel):** Configured via `client/vercel.json` with SPA fallback rewrites and `VITE_API_URL` pointing to the deployed API.
- **Backend (Vercel Serverless or Render):**
  - **Vercel:** Uses `server/vercel.json` and `server/api/index.js` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, optional `AI_API_KEY`).
  - **Render:** Pre-configured via `render.yaml` (`rootDir: server`, health check `/api/health`). Note that Render's free tier sleeps after inactivity (~30s cold start on first wake).

---

## Screenshots

### Login & Onboarding
![Login Screen](docs/screenshots/login.png)

### Productivity Dashboard & AI Assistant (Grid View)
![Dashboard Desktop](docs/screenshots/dashboard-desktop.png)

### Kanban Board View
![Kanban Board View](docs/screenshots/dashboard-board.png)

### AI Task Description & Step Breakdown Modal
![AI Task Modal](docs/screenshots/task-ai-modal.png)

### Mobile Responsive View (375px)
![Mobile View](docs/screenshots/dashboard-mobile.png)

---

## AI Tools & APIs Used

- **Runtime AI Provider:** Google Gemini REST API (`gemini-2.0-flash`) via `server/src/services/aiService.js`, with an automatic deterministic Mock AI fallback when `AI_API_KEY` is omitted.
- **Development Assistance:** AI coding assistants were used to accelerate scaffolding, review edge cases, and draft automated test coverage. All architecture decisions, Mongoose schemas, validation rules, security boundaries, and React components were reviewed and verified by the author.

---

## Independent Implementation Confirmation

I confirm that this submission was independently implemented for this assignment, without copying existing projects or templates, and that I understand and can explain the architecture, authentication flow, database design, and code across all modules.
