# TaskFlow — Scalable REST API with Auth & RBAC

A production-ready backend REST API built with Node.js, Express, MongoDB, and JWT authentication — featuring role-based access control (RBAC), full CRUD task management, Swagger documentation, and a React frontend.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh tokens) |
| Validation | express-validator |
| Security | Helmet, CORS, Rate Limiting, bcryptjs |
| Logging | Winston |
| Docs | Swagger / OpenAPI 3.0 |
| Frontend | React 18 + Vite |
| Deployment | Docker + Docker Compose |

---

## Features

### Backend
- **JWT Authentication** — access token (7d) + refresh token (30d) rotation
- **Role-Based Access Control** — `user` and `admin` roles with route-level guards
- **CRUD Tasks** — create, read, update, delete with filtering, search, sorting, pagination
- **API Versioning** — all routes under `/api/v1/`
- **Input Validation & Sanitization** — express-validator on every endpoint
- **Security** — Helmet headers, CORS, rate limiting (global + auth-specific), bcrypt password hashing
- **Logging** — Winston with file rotation (error.log + combined.log)
- **Error Handling** — centralized error middleware handling Mongoose, JWT, and validation errors
- **Swagger Docs** — interactive API docs at `/api-docs`
- **Health Check** — `GET /health` endpoint

### Frontend
- Register / Login with JWT stored in localStorage
- Protected dashboard (redirect if unauthenticated)
- Task CRUD with filters (status, priority), search, and pagination
- Task statistics panel
- Admin panel — user management, role changes, activate/deactivate users
- Auto token refresh on 401 responses
- Error/success feedback on all actions

---

## Project Structure

```
project/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js       # MongoDB connection
│   │   │   └── swagger.js        # OpenAPI spec
│   │   ├── controllers/
│   │   │   ├── authController.js # register, login, refresh, logout, me
│   │   │   ├── taskController.js # CRUD + stats + pagination
│   │   │   └── adminController.js# user management, dashboard
│   │   ├── middleware/
│   │   │   ├── auth.js           # protect, restrictTo, optionalAuth
│   │   │   ├── errorHandler.js   # global error + 404 handler
│   │   │   └── validate.js       # express-validator runner
│   │   ├── models/
│   │   │   ├── User.js           # schema, bcrypt hooks, indexes
│   │   │   └── Task.js           # schema, virtuals, text indexes
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── taskRoutes.js
│   │   │   └── adminRoutes.js
│   │   ├── utils/
│   │   │   ├── apiResponse.js    # sendSuccess, sendError, sendPaginated
│   │   │   └── logger.js         # Winston config
│   │   ├── validators/
│   │   │   ├── authValidators.js
│   │   │   └── taskValidators.js
│   │   └── server.js             # Express app entry point
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   └── TaskModal.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # global auth state
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── AdminPanel.jsx
│   │   ├── services/
│   │   │   └── api.js            # Axios instance + all API calls
│   │   ├── App.jsx               # routing + protected routes
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
└── docker-compose.yml
```

---

## Getting Started (Local without Docker)

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env — set MONGODB_URI and JWT secrets
npm install
npm run dev
```

Server starts at: `http://localhost:5000`
API Docs: `http://localhost:5000/api-docs`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend starts at: `http://localhost:3000`

---

## Getting Started (Docker)

```bash
# Clone the repo
git clone <your-repo-url>
cd project

# Copy and configure env
cp backend/.env.example backend/.env

# Start everything
docker-compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| API Docs | http://localhost:5000/api-docs |
| MongoDB | localhost:27017 |
| Redis | localhost:6379 |

---

## API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register new user |
| POST | `/api/v1/auth/login` | Public | Login, get JWT tokens |
| POST | `/api/v1/auth/refresh` | Public | Refresh access token |
| POST | `/api/v1/auth/logout` | JWT | Logout (invalidate refresh token) |
| GET | `/api/v1/auth/me` | JWT | Get current user |
| PUT | `/api/v1/auth/change-password` | JWT | Change password |

### Tasks

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/tasks` | JWT | List tasks (paginated, filtered) |
| POST | `/api/v1/tasks` | JWT | Create task |
| GET | `/api/v1/tasks/:id` | JWT | Get task by ID |
| PUT | `/api/v1/tasks/:id` | JWT | Update task |
| DELETE | `/api/v1/tasks/:id` | JWT | Delete task |
| GET | `/api/v1/tasks/stats` | JWT | Task statistics |

#### Query Parameters (GET /tasks)

| Param | Type | Example |
|---|---|---|
| page | integer | `1` |
| limit | integer | `10` |
| status | string | `todo`, `in-progress`, `completed` |
| priority | string | `low`, `medium`, `high` |
| search | string | `"fix bug"` |
| sortBy | string | `createdAt`, `dueDate`, `priority` |
| sortOrder | string | `asc`, `desc` |

### Admin (admin role required)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/admin/dashboard` | System stats |
| GET | `/api/v1/admin/users` | List all users |
| GET | `/api/v1/admin/users/:id` | Get user by ID |
| PUT | `/api/v1/admin/users/:id/role` | Change user role |
| PUT | `/api/v1/admin/users/:id/toggle-active` | Activate/deactivate user |
| DELETE | `/api/v1/admin/users/:id` | Delete user + their tasks |

---

## Database Schema

### User
```
_id        ObjectId (PK)
name       String (2-50 chars)
email      String (unique, indexed)
password   String (bcrypt, select: false)
role       Enum [user, admin] default: user
isActive   Boolean default: true
refreshToken String (select: false)
lastLogin  Date
createdAt  Date
updatedAt  Date
```

### Task
```
_id          ObjectId (PK)
title        String (3-100 chars)
description  String (max 1000)
status       Enum [todo, in-progress, completed]
priority     Enum [low, medium, high]
dueDate      Date
tags         [String] (max 10)
owner        ObjectId → User (indexed)
assignedTo   ObjectId → User
completedAt  Date (auto-set on status=completed)
createdAt    Date
updatedAt    Date
```

**Indexes:**
- `User`: `{ email: 1 }`, `{ role: 1 }`
- `Task`: `{ owner, status }`, `{ owner, createdAt }`, full-text on `title + description`

---

## Security Practices

- **Password Hashing** — bcrypt with salt rounds 12
- **JWT** — short-lived access tokens (7d), long-lived refresh tokens (30d) stored server-side for invalidation
- **Rate Limiting** — 100 req/15min globally; 20 req/15min on auth endpoints
- **Helmet** — sets 11 security-related HTTP headers
- **CORS** — configured to allow only the frontend origin
- **Input Sanitization** — `.escape()` and `.trim()` on all string inputs
- **Least Privilege** — users only access their own data; admins see all
- **No password in responses** — `select: false` on password field
- **Graceful shutdown** — handles SIGTERM/SIGINT, closes server cleanly

---

## Scalability Notes

### Horizontal Scaling
The API is **stateless** — JWT tokens carry all session info, so any number of server instances can run behind a load balancer (nginx, AWS ALB) without shared session state.

### Caching (Redis — optional)
A Redis instance is included in docker-compose. Common cache targets:
- Task stats (invalidate on task write)
- Admin dashboard stats
- Frequently read task lists

### Database Scaling
- Mongoose compound indexes on high-traffic query patterns
- Full-text search index on tasks for search queries
- Ready for MongoDB Atlas with connection pooling

### Microservices Path
The codebase is structured to extract into independent services:
- `auth-service` — handles user registration/login/token lifecycle
- `task-service` — handles CRUD, filtering, stats
- `admin-service` — handles user management
- Each service communicates via REST or a message broker (RabbitMQ / Kafka)

### Deployment
- Multi-stage Docker builds (builder → production) keep image size minimal
- Non-root user in Docker container for security
- Health check endpoint for load balancer and orchestrators (Kubernetes)
- Environment-based config via `.env` — no hardcoded secrets

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: 5000) |
| `NODE_ENV` | Yes | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Access token signing secret (32+ chars) |
| `JWT_EXPIRE` | No | Access token expiry (default: 7d) |
| `JWT_REFRESH_SECRET` | Yes | Refresh token signing secret |
| `JWT_REFRESH_EXPIRE` | No | Refresh token expiry (default: 30d) |
| `FRONTEND_URL` | Yes | Frontend origin for CORS |
| `RATE_LIMIT_MAX` | No | Max requests per window (default: 100) |
| `REDIS_URL` | No | Redis connection (optional caching) |

---

## API Docs

Interactive Swagger UI is available at:
```
http://localhost:5000/api-docs
```

Raw OpenAPI JSON (for Postman import):
```
http://localhost:5000/api-docs.json
```

To import into Postman: **Import → Link → paste the URL above**.

---

## Logs

Log files are written to `backend/logs/`:
- `error.log` — ERROR level only
- `combined.log` — all levels

Log rotation: max 5 files × 5MB each.
