# Tasklane: Personal To-Do App

A secure, multi-user task manager built with **React**, **Node.js/Express** and **MongoDB**. Every user signs in to a private account and can only ever see and change **their own** tasks. This rule is enforced in the backend on every task operation and is covered by automated tests.

Built for the GetFly Technologies Full Stack Developer Internship assignment (December 2026).

**Live demo:** https://personal-todo-app-self.vercel.app
**API health check:** https://tasklane-api-r1zr.onrender.com/api/health

> The backend runs on a free tier, so the first request after a period of inactivity can take up to a minute while it wakes up.

---

## Table of contents

1. [Key features](#key-features)
2. [What makes this submission different](#what-makes-this-submission-different)
3. [Screenshots](#screenshots)
4. [Tech stack](#tech-stack)
5. [Project structure](#project-structure)
6. [Getting started](#getting-started)
7. [Environment variables](#environment-variables)
8. [How accounts and private tasks work](#how-accounts-and-private-tasks-work)
9. [API reference](#api-reference)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Author](#author)

---

## Key features

| Area | What you can do |
| --- | --- |
| **User accounts** | Register, log in and log out. Every user has a separate account. |
| **Task management** | Create, view, edit and delete tasks. Mark tasks complete or reopen them. |
| **Task details** | Title, description, priority (low, medium, high) and due date and time. |
| **Task overview** | Pending, Completed, Overdue and Upcoming views, with live counts. Search by title or description, filter by priority and sort by due date, priority or newest. |
| **Profile** | View and update name and email, and change the password (the current password is required). |

## What makes this submission different

Beyond the required features, these extras are built in:

- **Privacy proven by tests.** Jest and Supertest tests show that a second user gets `404` when trying to view, edit, complete or delete someone else's task, and that ownership cannot be reassigned through the request body.
- **A dashboard that works as a control panel.** The tabs double as filters and show live counts. A completion progress bar shows how much is done, and a greeting line summarises what needs attention (for example, how many tasks are overdue).
- **Clear visual priorities.** Tasks have colour-coded priority edges, and overdue tasks are highlighted in red with "Overdue, was due ..." text.
- **Smart "Upcoming" view.** It shows pending tasks due within the next 7 days, computed on the server.
- **Dark mode.** It follows the system preference on first visit and is remembered afterwards.
- **Responsive and accessible UI.** It works on mobile, has keyboard focus styles, labelled controls, and respects reduced-motion settings.
- **Debounced search.** The search box waits briefly before calling the API, so it does not send a request on every keystroke. Search input is regex-escaped on the server.
- **Security hardening.** Passwords are hashed with bcrypt, and sessions use JWT. The API uses helmet security headers, login and register rate limiting, request size limits, input validation with clear error messages, and a CORS allow-list.
- **Developer experience.** There is a single-command local MongoDB via Docker Compose, `.env.example` files for both apps, and a health-check endpoint (`/api/health`).

## Screenshots

### Authentication

| Login | Register |
| --- | --- |
| ![Login page](screenshots/login.png) | ![Register page](screenshots/register.png) |

### Task management

| Dashboard | Overdue tab |
| --- | --- |
| ![Dashboard with tasks](screenshots/dashboard.png) | ![Overdue tasks](screenshots/overdue.png) |

| Add or edit a task | Dark mode |
| --- | --- |
| ![Task form](screenshots/task-form.png) | ![Dark mode](screenshots/dark-mode.png) |

### Profile and privacy

| Profile | Second user sees an empty list |
| --- | --- |
| ![Profile page](screenshots/profile.png) | ![Privacy check](screenshots/privacy.png) |

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite, React Router, plain CSS |
| Backend | Node.js, Express.js, JSON Web Tokens, bcryptjs, helmet, express-rate-limit |
| Database | MongoDB with Mongoose |
| Testing | Jest, Supertest, mongodb-memory-server |
| Tooling | Docker Compose (optional local MongoDB), Git and GitHub |

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── app.js              Express app, security middleware and routes
│   │   ├── server.js           Connects to MongoDB and starts the server
│   │   ├── models/             User.js, Task.js
│   │   ├── middleware/auth.js  Verifies the JWT and loads the user
│   │   └── routes/             auth.js, tasks.js, profile.js
│   └── tests/privacy.test.js   Task privacy and overview tests
├── frontend/
│   ├── src/
│   │   ├── api.js              fetch wrapper that attaches the token
│   │   ├── AuthContext.jsx     Login state shared across the app
│   │   ├── pages/              Login, Register, Dashboard, Profile
│   │   └── components/         TaskForm, TaskItem
│   └── vercel.json             SPA routing for deployment
├── screenshots/                Images used in this README
└── docker-compose.yml          Optional local MongoDB
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database: MongoDB Atlas (free tier), a local install, or Docker (`docker compose up -d`)

### 1. Clone the repository

```bash
git clone https://github.com/Aditi-Kamble/personal-todo-app.git
cd personal-todo-app
```

### 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
# edit .env and fill in the values (see Environment variables)
npm run dev               # API on http://localhost:5000
```

### 3. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
npm run dev               # App on http://localhost:5173
```

Open the URL printed by Vite, create an account and start adding tasks.

> If Vite starts on a different port (for example 5174) because 5173 is busy, that works as well. The API allows any `localhost` port during development.

## Environment variables

No real passwords, API keys or secrets are committed. `.env` files are git-ignored.

**`backend/.env`**

| Variable | Description |
| --- | --- |
| `PORT` | API port (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS, for example `http://localhost:5173` or your deployed URL (no trailing slash) |

**`frontend/.env`**

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API base URL, for example `http://localhost:5000/api` |

## How accounts and private tasks work

1. **Register and log in.** Both return a signed JWT. The frontend stores it and sends it as `Authorization: Bearer <token>` with every request. Logging out removes it.
2. **Authentication middleware.** `requireAuth` verifies the token and loads the user into `req.user`. All `/api/tasks` and `/api/profile` routes sit behind it. A missing or invalid token returns `401`.
3. **Ownership on every task.** Each task stores the `user` who created it. This value comes from the verified token and is never accepted from the request body.
4. **Every query is scoped to the owner.** List, stats, read, edit, complete/reopen and delete all start from `{ user: req.user._id }`. Another user's task id behaves exactly like an id that does not exist and returns `404`, so nothing about other users' data leaks.
5. **No shortcuts.** There is no admin login, no task sharing and no assigning tasks to other users.

## API reference

All endpoints are under `/api`. Task and profile endpoints need a valid token.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Log in and receive a token |
| GET | `/profile` | Get the current user |
| PUT | `/profile` | Update name and email |
| PUT | `/profile/password` | Change password (needs the current password) |
| GET | `/tasks` | List own tasks. Query: `status` (`pending`, `completed`, `overdue`, `upcoming`), `search`, `priority`, `sort` (`due`, `priority`, `newest`) |
| GET | `/tasks/stats` | Counts for the dashboard tabs |
| POST | `/tasks` | Create a task |
| GET | `/tasks/:id` | Get one of your tasks |
| PUT | `/tasks/:id` | Edit one of your tasks |
| PATCH | `/tasks/:id/toggle` | Complete or reopen |
| DELETE | `/tasks/:id` | Delete one of your tasks |
| GET | `/health` | Health check |

## Testing

```bash
cd backend
npm test
```

The tests start an in-memory MongoDB (the first run downloads a MongoDB binary, so it needs an internet connection) and check that:

- requests without a token are rejected with `401`
- the owner can read their own task
- another user's list never contains it
- another user cannot view, edit, complete or delete it (`404`), and the task is unchanged afterwards
- a `user` id sent in the request body cannot reassign ownership
- overdue and upcoming counts are calculated per user

## Deployment

This project is deployed on three free services:

| Part | Service | Notes |
| --- | --- | --- |
| Database | MongoDB Atlas | Allow access from `0.0.0.0/0` so the hosted backend can connect |
| Backend | Render (Web Service) | Root directory `backend`, build `npm install`, start `npm start`. Set the backend environment variables. `CLIENT_URL` is the Vercel URL. |
| Frontend | Vercel | Root directory `frontend`, framework Vite. Set `VITE_API_URL` to `https://<your-render-url>/api`. |

## Author

**Aditi Kamble**
GitHub: [github.com/Aditi-Kamble](https://github.com/Aditi-Kamble)