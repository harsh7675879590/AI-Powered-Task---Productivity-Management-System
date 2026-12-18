# AI-Powered Task & Productivity Manager

A responsive, full-stack MERN application that helps users organize daily tasks, track completion progress, filter and prioritize work, and use AI to generate task descriptions and break complex tasks into actionable steps.

- **Organization:** [SyncSaS Technologies on GitHub](https://github.com/SyncSas)
- **Live Frontend (Vercel):** [https://ai-task-productivity-manager.vercel.app](https://ai-task-productivity-manager.vercel.app)
- **Live Backend API (Vercel):** [https://ai-task-productivity-manager-api.vercel.app/api/health](https://ai-task-productivity-manager-api.vercel.app/api/health)

---

## Features

- **User Authentication & Isolation:** Secure registration and login with `bcryptjs` password hashing (cost factor 12) and stateless JWT authentication (`Authorization: Bearer <token>`). Every task query is strictly scoped to `req.user._id`.
- **Full Task CRUD:** Create, view, update, and delete tasks with priority (`low`, `medium`, `high`), status (`todo`, `in-progress`, `done`), deadlines, custom categories, and interactive step-by-step subtasks.
- **Search, Filtering & Sorting:** Debounced keyword search across titles and descriptions, filters for status, priority, and category, plus sorting by newest, oldest, deadline (null deadlines placed last), and priority.
- **Task Statistics & Progress Tracking:** Live KPI cards (`Total`, `To do`, `In progress`, `Done`, `Overdue`) and an animated completion percentage bar.
- **AI Task Assistant:**
  - **Dashboard AI Insights (`GET /api/ai/suggestions`):** Analyzes active tasks, overdue deadlines, and priorities directly on the dashboard to highlight top focus tasks and actionable productivity tips.
  - **Write Description:** Generates a clear, structured task description from the task title and category.
  - **Break Into Steps:** Splits a task into 4–6 actionable subtasks that can be added individually or all at once.
  - **Mock AI Fallback:** When `AI_API_KEY` is not configured, the backend automatically uses a clearly labeled deterministic Mock AI Service (`source: "mock"`) so all AI workflows can be tested out of the box.
- **Grid & Kanban Board Views:** Switch seamlessly between a responsive card grid and a 3-column status board (`To do`, `In progress`, `Done`) with quick status tabs and debounced search.
- **Responsive UI & Feedback States:** Built with custom CSS variables, `lucide-react` icons, split-screen auth with a 1-click demo login (`demo@taskmanager.ai` / `demo12345`), loading spinners, empty states, and inline validation/API error alerts.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, React Router DOM, Axios, Custom CSS (CSS Variables) |
| **Backend** | Node.js, Express.js, Mongoose, `express-validator`, `jsonwebtoken`, `bcryptjs` |
| **Security** | `helmet`, `cors`, `express-rate-limit` (on `/api/auth` and `/api/ai`), field allow-listing |
| **Database** | MongoDB (local MongoDB or MongoDB Atlas) |
| **AI Integration** | Google Gemini REST API (`gemini-2.0-flash`) with built-in Mock AI fallback |
| **Testing** | Node.js native test runner (`node --test`) + Supertest |

---

## Architecture & Technical Decisions

```text
React SPA (client/src)
  ├── AuthContext + ProtectedRoute  ──▶ JWT stored in localStorage, attached via Axios interceptor
  ├── useTasks + useDebounce        ──▶ Parallel /api/tasks & /api/tasks/stats requests
  └── Dashboard / TaskForm          ──▶ CRUD + AI suggestions UI
          │
          ▼ HTTP / JSON (CORS + Helmet + Rate Limit)
Express REST API (server/src)
  ├── routes/                       ──▶ express-validator rules + protect middleware
  ├── controllers/                  ──▶ Request orchestration & user-scoped Mongoose queries
  ├── services/aiService.js         ──▶ Gemini REST client + Mock AI fallback (15s timeout)
  ├── models/                       ──▶ User & Task schemas (MongoDB / Mongoose)
  └── middleware/errorHandler.js    ──▶ Centralized error formatting (11000, CastError, ApiError)
```

### Key Technical Decisions

1. **JWT in `Authorization` Header:** Chosen for stateless REST simplicity across separate frontend (Vercel) and backend (Render) origins without cross-site cookie issues. *Trade-off:* `httpOnly` cookies offer stronger XSS protection and would be the natural upgrade alongside refresh tokens for production hardening.
2. **Isolated AI Service Layer (`aiService.js`):** Controllers call `generateDescription` and `generateBreakdown` without knowing whether the result came from Gemini or the Mock AI provider. The API key stays strictly server-side, requests enforce a 15-second `AbortController` timeout, and responses return `source` (`"gemini"` or `"mock"`).
3. **Embedded Subtasks vs. Referenced User:** `Task.user` references `User._id` because users are queried independently, whereas `subtasks` are embedded inside `Task` because they always belong to and load with their parent task.
4. **Strict User Scoping & Field Allow-listing:** All task queries include `{ user: req.user._id }` (unauthorized access returns `404` without leaking existence), and `pick(req.body)` prevents mass assignment of protected fields like `user`.
5. **Route Ordering & Safe Sorting:** `/api/tasks/stats` is registered before `/api/tasks/:id` so `"stats"` is not parsed as an ObjectId. Deadline sorting converts dates to timestamps so tasks without deadlines always appear last.

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node 24)
- MongoDB (local MongoDB Server or a MongoDB Atlas cluster)
- Optional: Google Gemini API key

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/harsh7675879590/AI-Powered-Task---Productivity-Management-System.git
cd "AI-Powered Task & Productivity Management System"

npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment Variables

Copy the example environment files (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your `MONGO_URI` (e.g., `mongodb://127.0.0.1:27017/ai_task_manager` for local MongoDB) and a strong `JWT_SECRET`. Leave `AI_API_KEY` empty to use the built-in Mock AI Service, or set a Google Gemini API key.

### 3. Seed MongoDB & Run Locally

Seed the local MongoDB database with indexes, a demo account (`demo@taskmanager.ai` / `demo12345`), and 6 sample tasks:

```bash
npm run seed --prefix server
```

Open two terminals from the repository root:

```bash
# Terminal 1 - Backend API (http://localhost:5000)
npm run dev --prefix server

# Terminal 2 - React Frontend (http://localhost:5173)
npm run dev --prefix client
```

### 4. Run Automated Backend Tests & Production Build

```bash
npm test --prefix server
npm run build --prefix client
```

> **Deployment Note:** Both the React frontend (`client/vercel.json`) and Express API (`server/vercel.json` + `server/api/index.js`) are configured for Vercel serverless deployment, with a `render.yaml` blueprint also included for Render. When hosting on Render's free tier, the service sleeps after inactivity; the first request after idle may take ~30 seconds to wake up.

---

## Environment Variables

### Backend (`server/.env.example`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Express server port |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key used to sign/verify JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Allowed CORS origin for the React frontend |
| `AI_API_KEY` | No | `""` | Google Gemini API key (empty uses Mock AI fallback) |
| `AI_MODEL` | No | `gemini-2.0-flash` | Gemini model identifier |

### Frontend (`client/.env.example`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes | `http://localhost:5000/api` | Base URL for backend REST API requests |

---

## Database Schema

### `User` (`server/src/models/User.js`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | Auto | Primary key |
| `name` | String | Required, trim, max 60 | Display name |
| `email` | String | Required, unique, lowercase, trim | Indexed for login lookup |
| `password` | String | Required, minlength 8, `select: false` | Hashed via `bcryptjs` pre-save hook |
| `createdAt` / `updatedAt` | Date | Auto (`timestamps: true`) | Audit timestamps |

### `Task` (`server/src/models/Task.js`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | Auto | Primary key |
| `user` | ObjectId | Ref `User`, required, indexed | Ownership relationship (`User` 1 → N `Task`) |
| `title` | String | Required, trim, max 150 | Task title |
| `description` | String | Trim, max 2000, default `""` | Optional or AI-generated description |
| `priority` | String | Enum: `low`, `medium`, `high` | Default `medium` |
| `status` | String | Enum: `todo`, `in-progress`, `done` | Default `todo` |
| `category` | String | Trim, max 40, default `"General"` | Task category |
| `deadline` | Date | Nullable, default `null` | Due date |
| `subtasks` | Array | Embedded `{ _id, title, completed }` | Actionable checklist steps |
| `aiGenerated` | Boolean | Default `false` | Tracks whether AI assisted with the task |
| `createdAt` / `updatedAt` | Date | Auto (`timestamps: true`) | Audit timestamps |

Compound index: `{ user: 1, status: 1, deadline: 1 }`.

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
