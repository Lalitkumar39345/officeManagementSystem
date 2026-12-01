# Office Management System (OMS)

A full-stack **Office Management System (OMS)** built with **React**, **TypeScript**, **Tailwind CSS**, **Node.js**, **Express**, and **MySQL**. It supports role-based portals for **Admins**, **Managers**, and **Employees** covering attendance tracking, leave management, task assignment, client & project management, internal messaging, announcements, and notifications.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, `mysql2`, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MySQL 8.0+ / MariaDB (XAMPP compatible)

---

## Project Structure

```text
OMS/
├── backend/
│   ├── src/
│   │   ├── config/          # MySQL database connection pool
│   │   ├── controllers/     # Request handlers for all modules
│   │   ├── middlewares/     # JWT auth & role-based authorization
│   │   ├── models/          # Shared TypeScript interfaces/types
│   │   ├── routes/          # Express API route definitions
│   │   ├── services/        # Notification service
│   │   └── server.ts        # Express app entry point
│   ├── .env.example         # Backend environment variable template
│   ├── package.json
│   └── tsconfig.json
├── database/
│   └── schema.sql           # MySQL schema (10 tables) & seed data
└── frontend/
    ├── src/
    │   ├── api/             # Axios client with JWT interceptors
    │   ├── components/      # Shared UI components (Navbar, Sidebar, Widgets, etc.)
    │   ├── context/         # AuthContext
    │   ├── layouts/         # Role-specific layouts (Admin, Manager, Employee)
    │   ├── pages/           # Role-specific pages & internal chat
    │   ├── App.tsx          # Application routes
    │   └── main.tsx
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.ts
```

---

## Core Features by Role

### Admin (`/admin`)
- Dashboard overview & system monitoring
- **Broadcasts / Announcements** targeted to `all`, `employee`, or `manager` with priority levels (`normal`, `important`, `urgent`)
- **Client Management** (confidential client directory restricted to Admins)
- **Project Management** (create, assign managers, update, delete)
- **Employee / User Management** (create, update, delete users & roles)
- **Attendance**, **Leave Requests**, **Task Assignment**, and **Internal Chat**

### Manager (`/manager`)
- Team & operations dashboard
- View assigned **Projects** (with client details hidden) and delegate employees via project assignments
- Manage team **Employees**, **Attendance**, **Leave Approvals**, **Tasks**, and **Internal Chat**

### Employee (`/dashboard`)
- Personal dashboard with announcements and quick stats
- **Attendance** (punch in / punch out and attendance history)
- **Leave Applications** (apply and track approval status)
- **My Tasks** & **My Projects** (view assignments and update task status)
- **Internal Chat** & **Notifications**

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MySQL 8.0+** or **MariaDB** (e.g., via **XAMPP**)

### 1. Database Setup
1. Start MySQL (e.g., via XAMPP Control Panel).
2. Import [`database/schema.sql`](./database/schema.sql) using phpMyAdmin or the MySQL CLI:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
   This creates the `oms_db` database, all 10 tables (`users`, `attendance`, `leaves`, `tasks`, `messages`, `notifications`, `clients`, `projects`, `project_assignments`, `announcements`), and initial seed data.

### 2. Backend Setup
1. Navigate to the backend folder and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create a `.env` file from `.env.example` and update values as needed:
   ```env
   PORT=5000
   NODE_ENV=development

   # MySQL Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=oms_db

   # JWT Configuration
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRES_IN=24h
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```
   The API will run at `http://localhost:5000/api` (health check: `GET /api/health`).

### 3. Frontend Setup
1. Open a new terminal, navigate to the frontend folder, and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. *(Optional)* Configure `VITE_API_URL` in `frontend/.env` if your backend is not running on the default URL (`http://localhost:5000/api`):
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`.

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Run development server with hot-reload (`tsx watch src/server.ts`)
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled production server (`node dist/server.js`)

### Frontend (`frontend/`)
- `npm run dev` — Start Vite development server (port `5173`)
- `npm run build` — Type-check and build production bundle (`tsc && vite build`)
- `npm run preview` — Preview the production build locally

---

## Default Seed Accounts

After importing `database/schema.sql`, you can log in with the following pre-seeded accounts:

| Role     | Email             | Password      |
| -------- | ----------------- | ------------- |
| Admin    | `admin@oms.com`   | `admin123`    |
| Manager  | `manager@oms.com` | `manager123`  |
| Employee | `alex@oms.com`    | `employee123` |
| Employee | `sarah@oms.com`   | `employee123` |

---

## API Overview

Base URL: `http://localhost:5000/api`

| Endpoint Group       | Description                                      |
| -------------------- | ------------------------------------------------ |
| `/api/health`        | API server health check                          |
| `/api/auth`          | Authentication (`POST /login`)                   |
| `/api/users`         | User profile & Admin/Manager user management     |
| `/api/attendance`    | Punch in/out & attendance logs                   |
| `/api/leaves`        | Leave applications & approval status updates     |
| `/api/tasks`         | Task creation, listing, and status updates       |
| `/api/clients`       | Admin-only client directory CRUD                 |
| `/api/projects`      | Project management & employee assignments        |
| `/api/announcements` | Role-targeted broadcasts                         |
| `/api/chat`          | Direct messaging conversations & read receipts   |
| `/api/notifications` | User notifications & read state management       |
