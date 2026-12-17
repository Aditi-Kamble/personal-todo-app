# Tasklane: Personal To-Do App

A multi-user task manager. Every person signs in to their own account and can only ever see and change **their own** tasks. Built for the GetFly Technologies internship assignment (December 2026).

## Key features

- **Accounts**: register, log in, log out. Passwords are hashed with bcrypt and sessions use JWT.
- **Tasks**: create, view, edit, delete, and mark complete or reopen.
- **Task details**: title, description, priority (low, medium, high) and due date and time.
- **Overview**: Pending, Completed, Overdue and Upcoming (due in the next 7 days) tabs with live counts, plus search, priority filter and sorting.
- **Profile**: update name and email, and change password (the current password is required).
- **Extras**: completion progress bar, overdue highlighting, colour-coded priorities, dark mode, responsive layout, rate-limited login, security headers (helmet), and automated privacy tests.

## Technologies

| Layer | Stack |
| --- | --- |
| Frontend | React 18, Vite, React Router, plain CSS |
| Backend | Node.js, Express.js, JWT, bcryptjs, helmet, express-rate-limit |
| Database | MongoDB with Mongoose |
| Tests | Jest, Supertest, mongodb-memory-server |

## Project structure

```
backend/
  src/
    app.js              Express app and middleware
    server.js           Connects to MongoDB and starts the server
    models/             User.js, Task.js
    middleware/auth.js  Verifies the JWT and loads the user
    routes/             auth.js, tasks.js, profile.js
  tests/privacy.test.js Proves users cannot touch each other's tasks
frontend/
  src/
    api.js              fetch wrapper that attaches the token
    AuthContext.jsx     Login state shared across the app
    pages/              Login, Register, Dashboard, Profile
    components/         TaskForm, TaskItem
docker-compose.yml      Optional local MongoDB
```

## Setup

### Prerequisites
Node.js 18+ and a MongoDB instance (local, Docker, or a free MongoDB Atlas cluster).

For a local MongoDB with Docker: `docker compose up -d`

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env     # then edit .env (see below)
npm run dev              # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

### Environment variables

`backend/.env`

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens. Keep it secret. |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS |

`frontend/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API base URL, e.g. `http://localhost:5000/api` |

No real secrets are committed. `.env` is git-ignored.

## How accounts and private tasks work

1. **Registration and login** return a signed JWT. The frontend sends it as `Authorization: Bearer <token>` on every request. Logging out removes the token from the browser.
2. The `requireAuth` middleware verifies the token and loads the user into `req.user`. All `/api/tasks` and `/api/profile` routes sit behind it.
3. Every task stores the `user` who created it. That value is set from the verified token, never from the request body.
4. **Every task query is scoped to the logged-in user** (`{ _id, user: req.user._id }`) for list, stats, read, edit, toggle and delete. Another user's task id returns the same `404` as an id that does not exist, so nothing leaks. This is enforced in the backend, not just hidden in the UI.
5. There is no admin role, no sharing and no assigning tasks to others.

## API summary

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET / PUT | `/api/profile` | View or update profile |
| PUT | `/api/profile/password` | Change password |
| GET | `/api/tasks?status=&search=&priority=&sort=` | List own tasks (`status`: pending, completed, overdue, upcoming) |
| GET | `/api/tasks/stats` | Counts for the dashboard |
| POST | `/api/tasks` | Create task |
| GET / PUT / DELETE | `/api/tasks/:id` | Read, edit, delete own task |
| PATCH | `/api/tasks/:id/toggle` | Complete or reopen |

## Tests

```bash
cd backend
npm test
```
The privacy tests start an in-memory MongoDB (the first run downloads a MongoDB binary, so it needs internet). They check that a second user gets `401` without a token and `404` when trying to view, edit, complete or delete someone else's task, and that ownership cannot be reassigned through the request body.

## Screenshots

Add your screenshots to a `screenshots/` folder and link them here:

| Login | Dashboard | Profile |
| --- | --- | --- |
| ![Login](screenshots/login.png) | ![Dashboard](screenshots/dashboard.png) | ![Profile](screenshots/profile.png) |

## Author

Aditi Kamble: [github.com/Aditi-Kamble](https://github.com/Aditi-Kamble)
