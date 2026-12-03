# Interview Tracker

A full-stack technical interview management application for conducting structured candidate interviews, tracking theory and practical evaluations in real time, and managing a reusable question bank.

**Live Demo:** [interview-tracker-eight-sigma.vercel.app](https://interview-tracker-eight-sigma.vercel.app)

---

## Features

- **Authentication & User Ownership**
  - Email registration with **OTP verification** (powered by Brevo API in production or SMTP locally)
  - JWT access tokens with automatic **refresh token** rotation
  - Scoped per-user candidates, question banks, and reviews
- **Candidate Management & Fast Review Setup**
  - Manage candidate profiles on `/candidates`
  - **Searchable candidate selector** and **inline "+ New Candidate"** quick-add directly inside **Start a Review** (`/reviews`) so interviewers can create a candidate and launch a review in one step
- **Theory & Practical Question Bank**
  - Organize theory questions by topic with expected answers
  - Maintain a separate bank of practical coding/hands-on tasks
  - Pick questions **manually** (with search/filter) or **generate randomly** by count and topic
- **Live Interview Runner (`/reviews/:reviewId/interview`)**
  - Step-by-step theory evaluation with toggleable expected answers, answer marking (`correct` / `incorrect`), and drag-and-drop question reordering
  - Practical task phase with built-in **start / stop / reset timers** and scoring
  - Track pending topics and finalize the review
- **Review History & Summary**
  - Browse all draft and completed reviews in `/history`
  - View detailed breakdowns and scores on `/reviews/:reviewId/summary`

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, React Router v7, Axios |
| **Backend** | Node.js, Express 5, TypeScript, `pg` (PostgreSQL), JWT, bcryptjs |
| **Database** | PostgreSQL (with SQL migrations & seed runner) |
| **Email (OTP)** | Brevo Transactional Email API (HTTPS) / Nodemailer (SMTP fallback) |
| **Hosting** | Vercel (Frontend), Render (Backend API), Neon (PostgreSQL) |

---

## Project Structure

```text
Interview Tracker/
├── backend/                  # Express API, PostgreSQL repositories, migrations & seeds
│   ├── src/
│   │   ├── config/           # Environment & PostgreSQL pool configuration
│   │   ├── database/         # SQL migrations (001–016), migrate.ts, seed.ts
│   │   ├── middleware/       # Auth, validation, logging, error handling
│   │   └── modules/          # auth, candidates, questions, reviews, dashboard
│   └── tests/                # Unit and integration tests
├── frontend/                 # React SPA built with Vite
│   ├── src/
│   │   ├── api/              # Axios client & endpoint wrappers
│   │   ├── components/       # ProtectedRoute & shared UI
│   │   ├── hooks/            # Auth context & hooks
│   │   ├── layouts/          # App shell & navigation
│   │   ├── pages/            # Home, Login, Register, Candidates, Questions, Review, Interview, History, Summary
│   │   └── routes/           # React Router configuration
│   └── vercel.json           # SPA rewrite rules for Vercel
├── docs/                     # Architecture docs, specs & ER diagram
├── package.json              # Root npm workspace orchestrator
└── README.md
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create `backend/.env` with your local PostgreSQL and auth settings:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/interview_tracker
JWT_SECRET=your-secret-key

# Optional: CORS origins (comma-separated, localhost:5173 is allowed by default)
CORS_ORIGIN=http://localhost:5173

# Email OTP (choose Brevo API or SMTP; in development without either, OTP is logged to console)
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=Interview Tracker

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
```

*(Optional)* For the frontend, `frontend/.env` can override the API URL (`VITE_API_URL=http://localhost:3000`). By default it points to `http://<hostname>:3000`.

### 3. Run Database Migrations & Seed
```bash
cd backend
npm run migrate
npm run seed
```

### 4. Start Development Servers
From the project root, start both backend and frontend concurrently:
```bash
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:3000` (health check: `GET /health`)

---

## Deployment Architecture

- **Database (Neon):** Run `DATABASE_URL="<neon-url>" npm run migrate` from `backend/`.
- **Backend (Render Web Service):**
  - Root Directory: `backend`
  - Build Command: `npm install --include=dev && npm run build`
  - Start Command: `npm start`
  - Environment Variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`
- **Frontend (Vercel):**
  - Root Directory: `frontend`
  - Framework Preset: `Vite` (`npm run build` → `dist`)
  - Environment Variable: `VITE_API_URL` (Config) set to your Render backend URL

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Run backend and frontend concurrently in dev mode |
| `npm run dev:backend` | Run only the backend API in watch mode |
| `npm run dev:frontend` | Run only the frontend Vite server |
| `npm run build` | Build both backend (`tsc`) and frontend (`vite build`) |
| `npm run start` | Start the compiled production backend (`node dist/server.js`) |
| `npm run migrate --workspace=backend` | Apply pending SQL migrations |
| `npm run seed --workspace=backend` | Run idempotent database seed files |

---

## Documentation

Additional architectural notes and schemas are available in [`docs/`](./docs):
- [Entity Relationship Diagram](./docs/database/er-diagram.md)
- [Backend Architecture Guide](./docs/backend-architecture.md)
- [Backend Architecture Reference](./docs/backend-architecture-reference.md)
- [Product Specifications](./docs/interview-tracker-spec.md)
