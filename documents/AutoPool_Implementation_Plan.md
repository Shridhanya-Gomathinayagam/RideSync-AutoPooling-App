# AutoPool – Implementation Plan

## 1. Project Overview

**AutoPool** is a college-based auto-pooling web application (MERN stack) that helps students travelling in similar directions at similar times share an auto and split the estimated fare.

- **Single User Role:** Student (no admin, driver, or operator accounts).
- **Database Collections:** `users`, `rides`, `rideRequests`, `notifications`.

---

## 2. Technical Decisions & Risk Mitigations

| Area | Decision |
|---|---|
| **Duplicate Request Prevention** | Partial unique index on `rideRequests` for `{ rideId: 1, studentId: 1 }` with `partialFilterExpression: { status: { $in: ['PENDING', 'ACCEPTED'] } }` so students can re-request after `REJECTED` or `CANCELLED`. |
| **Concurrency & Seat Consistency** | Atomic conditional updates (`findOneAndUpdate` checking `status: 'PENDING'` on `rideRequests`, then `findOneAndUpdate` checking `status: 'OPEN'` and `$expr: { $lt: ['$seatsBooked', '$totalSeats'] }` on `rides`, with rollback if the second fails). Works on both Atlas replica sets and standalone/test MongoDB instances. |
| **Ride Status (`FULL`)** | `totalSeats >= 1` (`seatsBooked` starts at `1`). `FULL` is derived/synced consistently whenever `seatsBooked >= totalSeats`, blocking new join requests or acceptances. |
| **College Email Validation** | Standard email format validation by default, with an optional `ALLOWED_EMAIL_DOMAIN` environment variable for campus-domain restriction. |
| **JWT Transport** | `Authorization: Bearer <token>` stored in `localStorage` via Axios request interceptor, avoiding cross-origin cookie `SameSite` issues. |
| **Privacy** | `passwordHash` and other students' `phone` numbers are never exposed on ride or request endpoints (`phone` is only returned on `/api/auth/me` and `/api/users/me`). `autoPhone` is visible to authenticated students. |
| **Testing Isolation** | Dedicated test MongoDB URI or `mongodb-memory-server` for Jest + Supertest to avoid mutating development/production Atlas data. |

---

## 3. Milestone-Based Implementation Plan

### Milestone 1 – Project Foundation
- **Features:** Scaffold `server/` (Express, CORS, dotenv, centralized error handler, `/api/health`) and `client/` (Vite, React, Tailwind CSS, React Router, Axios base instance); configure MongoDB Atlas connection.
- **Main Files:**
  - Backend: `server/package.json`, `server/.env.example`, `server/server.js`, `server/config/db.js`, `server/middleware/errorMiddleware.js`, `server/routes/healthRoutes.js`
  - Frontend: `client/package.json`, `client/vite.config.js`, `client/tailwind.config.js`, `client/src/main.jsx`, `client/src/App.jsx`, `client/src/services/api.js`
- **API Endpoints:** `GET /api/health`
- **Database Work:** Configure Mongoose connection (`connectDB`) and verify Atlas connectivity.
- **Verification:** `GET /api/health` returns `200 OK`; frontend dev server boots and reaches backend health endpoint; `npm run build` succeeds.
- **Dependencies:** None.

### Milestone 2 – Database and Authentication
- **Features:** All 4 Mongoose schemas + indexes; student registration, login, logout, JWT auth middleware, `express-validator` rules, `AuthContext` + protected routes, and profile view/edit + password change.
- **Main Files:**
  - Backend: `server/models/User.js`, `server/models/Ride.js`, `server/models/RideRequest.js`, `server/models/Notification.js`, `server/middleware/authMiddleware.js`, `server/middleware/validateMiddleware.js`, `server/controllers/authController.js`, `server/controllers/userController.js`, `server/routes/authRoutes.js`, `server/routes/userRoutes.js`
  - Frontend: `client/src/context/AuthContext.jsx`, `client/src/components/ProtectedRoute.jsx`, `client/src/components/Navbar.jsx`, `client/src/pages/LoginPage.jsx`, `client/src/pages/RegisterPage.jsx`, `client/src/pages/ProfilePage.jsx`
- **API Endpoints:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/users/me`, `PATCH /api/users/me/password`
- **Database Work:** Define `users`, `rides`, `rideRequests`, `notifications` schemas with `timestamps: true` and all required/recommended indexes.
- **Verification:** Jest + Supertest for auth/profile/validation; Vitest for Login/Register forms.
- **Dependencies:** Milestone 1.

### Milestone 3 – Core Ride Functionality
- **Features:** Create Ride (`seatsBooked = 1`), Dashboard / Available Rides (today's rides first, hide `COMPLETED`/`CANCELLED` by default, search & filters), Ride Details, Ride Edit/Status updates (`OPEN`/`CLOSED`/`CANCELLED`/`COMPLETED`), and My Rides (Created / Joined / Past tabs).
- **Main Files:**
  - Backend: `server/controllers/rideController.js`, `server/routes/rideRoutes.js`, `server/utils/fare.js`
  - Frontend: `client/src/components/RideCard.jsx`, `client/src/components/StatusBadge.jsx`, `client/src/pages/DashboardPage.jsx`, `client/src/pages/CreateRidePage.jsx`, `client/src/pages/RideDetailsPage.jsx`, `client/src/pages/MyRidesPage.jsx`
- **API Endpoints:** `GET /api/rides`, `POST /api/rides`, `GET /api/rides/:id`, `PATCH /api/rides/:id`, `PATCH /api/rides/:id/status`, `GET /api/rides/my`
- **Database Work:** Ride queries using `{ status, departureAt }` and `{ createdBy }` indexes; safe field projection.
- **Verification:** Supertest for ride creation, `seatsBooked = 1`, filters, creator authorization, and phone privacy; Vitest for `RideCard` and `CreateRidePage`.
- **Dependencies:** Milestone 2.

### Milestone 4 – Join Requests and Seat Management
- **Features:** Request to Join flow, Manage Requests (creator-only Accept/Reject), My Requests (list + cancel pending), atomic seat reservation, `farePerPerson` recalculation, `FULL` status sync, and duplicate active request prevention.
- **Main Files:**
  - Backend: `server/controllers/requestController.js`, `server/routes/requestRoutes.js`
  - Frontend: `client/src/pages/RequestJoinPage.jsx`, `client/src/pages/ManageRequestsPage.jsx`, `client/src/pages/MyRequestsPage.jsx`
- **API Endpoints:** `POST /api/rides/:rideId/requests`, `GET /api/rides/:rideId/requests`, `GET /api/requests/my`, `PATCH /api/requests/:id/accept`, `PATCH /api/requests/:id/reject`, `PATCH /api/requests/:id/cancel`
- **Database Work:** Atomic conditional updates on `rideRequests` and `rides`; enforce partial unique index.
- **Verification:** Supertest for self-request block, duplicate request block, re-request after reject/cancel, seat/fare math, and concurrent acceptance race condition (`Promise.all`).
- **Dependencies:** Milestone 3.

### Milestone 5 – Notifications and Final UI
- **Features:** In-app notifications for 6 events (request created, accepted, rejected, ride updated, cancelled, completed), Notifications page + Navbar unread badge, mark single/all as read, click-through navigation, responsive polish, loading/empty/error/confirmation states.
- **Main Files:**
  - Backend: `server/controllers/notificationController.js`, `server/routes/notificationRoutes.js`, `server/utils/notify.js`
  - Frontend: `client/src/pages/NotificationsPage.jsx`, `client/src/components/ConfirmDialog.jsx`, `client/src/components/EmptyState.jsx`, `client/src/components/LoadingSpinner.jsx`
- **API Endpoints:** `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **Database Work:** Notification queries indexed by `{ recipientId, isRead, createdAt }`.
- **Verification:** Supertest for all 6 notification events and read authorization; Vitest for `NotificationsPage` and `Navbar`.
- **Dependencies:** Milestone 4.

### Milestone 6 – Testing and Deployment
- **Features:** End-to-end workflow testing, security audit, Postman notes, `README.md` + `.env.example` finalization, production deployment to cloud hosts + MongoDB Atlas.
- **Verification:** Full Jest + Supertest suite, full Vitest + RTL suite, production build, and live smoke test of all 11 pages.
- **Dependencies:** Milestone 5.

---

## 4. Critical Path & Effort Summary

- **Critical Path:** `M1 (Foundation) → M2 (Schemas & Auth) → M3 (Rides) → M4 (Requests & Atomic Seats) → M5 (Notifications & Polish) → M6 (Testing & Deployment)`
- **Estimated Total Effort:** ~13.5–18.5 hours.
