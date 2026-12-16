# RideSync - Auto Pooling App

**Live Application : https://ridesync-autopooling-app-client-peach.vercel.app/**

**RideSync** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application built for college students to share auto-rickshaw rides along overlapping routes and split the estimated fare fairly.

---

## 1. Project Overview

### Problem Statement
College students commuting between campus gates, hostels, metro stations, railway stations, and nearby city hubs frequently book separate auto-rickshaws for the same direction and time window. Solo rides increase per-student travel costs and reduce seat utilization.

### Purpose & Value
RideSync solves this by connecting students within a single college community:
- **Ride Creators (Hosts)** publish an auto ride with main pickup/drop-off points, departure time, auto/driver contact, total seat capacity, and estimated total fare.
- **Co-Riders (Passengers)** search upcoming rides, submit join requests with their own custom pickup/drop-off stops, and track approval status.
- **Fair Fare Splitting & Seat Safety:** Seat capacity includes the creator (`seatsBooked` starts at `1`), pending requests do not reserve seats, and accepting a request atomically reserves a seat and recalculates the estimated per-person fare.

---

## 2. Features and Functionality

All features listed below are implemented in the current codebase:

- **Student Authentication & Session Management:**
  - Register with Full Name, Student ID, College Email, Phone Number, and Password (hashed with `bcryptjs`).
  - Log in with JWT (`Authorization: Bearer <token>`), automatic session restoration via `GET /api/auth/me`, protected routes (`ProtectedRoute`), guest-only redirects (`GuestRoute`), and logout.
  - Backend profile update (`PATCH /api/users/me`) and password change (`PATCH /api/users/me/password`) endpoints.
- **Ride Discovery & Search (`/dashboard`):**
  - Lists active/upcoming rides (`OPEN` and `FULL`; hides `CANCELLED` and `COMPLETED` by default).
  - Search by pickup location and destination, filter by travel date and minimum available seats, and sort by earliest departure, lowest total fare, or most seats.
- **Create, Edit & Cancel Rides (`/rides/new`, `/rides/:id/edit`):**
  - Validated ride creation form with live fare-split and seat-allocation preview.
  - Creator-only editing (prevents lowering `totalSeats` below `seatsBooked` or editing cancelled/completed rides) and cancellation.
- **Ride Details & Request to Join (`/rides/:id`):**
  - Displays route visualizer, departure time, auto/driver phone (visible to authenticated students; student phone numbers remain private), seat breakdown, estimated per-person fare, notes, and accepted passengers.
  - Students can submit a join request with custom pickup/drop-off stops, preferred boarding time, and an optional message.
- **Manage Incoming Requests (`/rides/:id/requests`):**
  - Creator-only view to accept or reject `PENDING` requests.
  - Atomic seat reservation prevents concurrent overbooking and automatically transitions ride status to `FULL` when capacity is reached.
- **My Rides (`/my-rides`) & My Requests (`/my-requests`):**
  - **My Rides:** Tabs for *Created & Upcoming*, *Joined Rides*, and *Past & Cancelled*.
  - **My Requests:** Lists outgoing requests with status badges (*Pending*, *Accepted*, *Rejected*, *Withdrawn*), 3-step progress timeline, and withdrawal for `PENDING` requests (allowing re-requests afterward).
- **In-App Notifications (`NotificationBell` in `Navbar`):**
  - Generates notifications on join request submission, acceptance, rejection, and withdrawal.
  - Displays unread count badge, dropdown panel, mark-as-read, mark-all-as-read, and click-through navigation to the related ride or request page.

---

## 3. Technology Stack

| Category | Technologies & Libraries |
|---|---|
| **Frontend** | React 18 (`^18.3.1`), Vite (`^4.3.4` plugin / Vite 7), React Router DOM (`^7.1.1`), Tailwind CSS (`^3.4.17`), Axios (`^1.7.9`), Lucide React (`^0.469.0`) |
| **Backend** | Node.js (`v22.14.0`), Express.js (`^4.21.2`), Mongoose (`^8.9.5`), JSON Web Tokens (`jsonwebtoken ^9.0.3`), `bcryptjs` (`^3.0.3`), `express-validator` (`^7.3.2`), `cors` (`^2.8.5`), `dotenv` (`^16.4.7`) |
| **Database** | MongoDB Atlas (4 Mongoose collections: `users`, `rides`, `rideRequests`, `notifications`) |
| **Testing & Dev Tools** | Jest (`^30.5.2`), Supertest (`^7.3.2`), `mongodb-memory-server` (`^12.0.0`), Vitest (`^5.1.2`), React Testing Library (`^16.3.3`), `@testing-library/jest-dom` (`^8.0.0`), `jsdom` (`^29.1.1`) |
| **AI Development Tool** | [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (`frigga.code0`) |

---

## 4. Application Architecture

RideSync follows a decoupled client-server architecture:
- **Frontend (`client/`):** React SPA bundled with Vite. A shared Axios instance ([api.js](client/src/services/api.js)) attaches the JWT from `localStorage` (`ridesync_token`) on every request, while [AuthContext.jsx](client/src/context/AuthContext.jsx) manages user session state.
- **Backend (`server/`):** Express REST API with route-level `express-validator` validation ([validateMiddleware.js](server/middleware/validateMiddleware.js)), JWT verification ([authMiddleware.js](server/middleware/authMiddleware.js)), and centralized error handling ([errorMiddleware.js](server/middleware/errorMiddleware.js)).
- **Database (MongoDB Atlas):** Connected via Mongoose ([db.js](server/config/db.js)) with schema-level indexes, including a partial unique index on `rideRequests` (`{ rideId: 1, studentId: 1 }` for `PENDING` and `ACCEPTED` statuses) and atomic conditional updates in [requestController.js](server/controllers/requestController.js) to prevent overbooking.

```mermaid
flowchart LR
  User["Student Browser\n(React + Vite + Tailwind)"] -->|"Axios + Bearer JWT\n/api/*"| API["Express.js REST API\n(server/server.js)"]
  API -->|"Auth & Validation\n(JWT + express-validator)"| Controllers["Controllers\n(auth, user, ride, request, notification)"]
  Controllers -->|"Mongoose ODM\n(Atomic Updates & Indexes)"| DB[("MongoDB Atlas\nusers, rides, rideRequests, notifications")]
```

### Core API Endpoints

| Domain | Endpoints | Access |
|---|---|---|
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / Protected |
| **Users** | `PATCH /api/users/me`, `PATCH /api/users/me/password` | Protected |
| **Rides** | `GET /api/rides`, `GET /api/rides/my`, `GET /api/rides/:id`, `POST /api/rides`, `PATCH /api/rides/:id`, `PATCH /api/rides/:id/cancel` | Protected (Edit/Cancel: Creator only) |
| **Requests** | `POST /api/rides/:rideId/requests`, `GET /api/rides/:rideId/requests`, `GET /api/requests/my`, `PATCH /api/requests/:id/accept`, `PATCH /api/requests/:id/reject`, `PATCH /api/requests/:id/cancel` | Protected (Accept/Reject: Creator only; Withdraw: Student only) |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` | Protected (Recipient only) |

---

## 5. Project Structure

```text
Frigga/
├── client/                          # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/              # BrandGraphics, Navbar, NotificationBell, ProtectedRoute, RideCard, RideForm, StatusBadge
│   │   ├── context/                 # AuthContext.jsx (JWT session & auth actions)
│   │   ├── pages/                   # 9 pages: Login, Register, Dashboard, CreateRide, RideDetails, EditRide, ManageRequests, MyRides, MyRequests
│   │   ├── services/                # api.js (Axios instance + Bearer token interceptor)
│   │   ├── tests/                   # Vitest + RTL test suites (auth, rides, requests, notifications, e2e_edge_cases)
│   │   ├── App.jsx                  # React Router routes
│   │   └── main.jsx                 # Entry point
│   ├── .env.example                 # Frontend environment template (VITE_API_URL)
│   ├── package.json
│   └── vite.config.js               # Vite + Vitest config & /api dev proxy
├── server/                          # Node.js + Express + Mongoose backend
│   ├── config/db.js                 # MongoDB Atlas connection helper
│   ├── controllers/                 # authController, userController, rideController, requestController, notificationController
│   ├── middleware/                  # authMiddleware, errorMiddleware, validateMiddleware
│   ├── models/                      # User, Ride, RideRequest, Notification schemas & indexes
│   ├── routes/                      # healthRoutes, authRoutes, userRoutes, rideRoutes, requestRoutes, notificationRoutes
│   ├── tests/                       # Jest + Supertest suites (auth, rides, requests, notifications, e2e_security)
│   ├── utils/                       # generateToken.js, notify.js, rideFormat.js
│   ├── .env.example                 # Backend environment template
│   ├── jest.config.js
│   ├── package.json
│   └── server.js                    # Express app entry point
├── Code0 Activities/                # Captured Code0 VS Code extension activity screenshots
├── documents/                       # Implementation plan, phase notes & deployment readiness report
├── .gitignore
└── README.md
```

---

## 6. Installation and Setup

### Prerequisites
- **Node.js** v18+ (verified on `v22.14.0`) and **npm** v9+ (verified on `10.9.2`)
- A **MongoDB Atlas** cluster (with Network Access configured for your IP or `0.0.0.0/0` during development)

### Step 1: Clone the Repository

```powershell
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Frigga
```

### Step 2: Backend Setup (`server/`)

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and set your values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ridesync?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
```

### Step 3: Frontend Setup (`client/`)

```powershell
cd ..\client
npm install
Copy-Item .env.example .env
```

`client/.env` defaults to:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 7. Running the Application

Start the backend and frontend in two separate terminals:

```powershell
# Terminal 1 – Backend (http://localhost:5000)
cd server
npm run dev
```

```powershell
# Terminal 2 – Frontend (http://localhost:5173)
cd client
npm run dev
```

- **Frontend URL:** `http://localhost:5173`
- **Backend Health Check:** `http://localhost:5000/api/health`
- **Frontend Production Build Check:** `cd client; npm run build`

---

## 8. Screenshots and Demonstration

- **Live Demo URL:** `<LIVE_DEMO_URL_PENDING_DEPLOYMENT>`
- *(Deployment readiness has been verified in [PHASE_7_DEPLOYMENT_READINESS_REPORT.md](documents/PHASE_7_DEPLOYMENT_READINESS_REPORT.md); hosting setup is pending.)*

### Application Screenshots *(Pending Capture)*
Capture screenshots of the running local or deployed app and save them under `documents/screenshots/` using the placeholders below:

| Screen | Expected Path | Status |
|---|---|---|
| Login Page | `documents/screenshots/01-login.png` | Pending capture |
| Dashboard / Find Rides | `documents/screenshots/02-dashboard.png` | Pending capture |
| Create Ride + Live Fare Preview | `documents/screenshots/03-create-ride.png` | Pending capture |
| Ride Details & Request to Join | `documents/screenshots/04-ride-details.png` | Pending capture |
| Manage Requests & Notifications | `documents/screenshots/05-manage-requests.png` | Pending capture |

### Code0 Evidence Screenshots *(Available in Repository)*
- [Activity 1 - Project Architecture.png](Code0%20Activities/Activity%201%20-%20Project%20Architecture.png)
- [Activity 2 - Frontend Pages Dependency Mapping.png](Code0%20Activities/Activity%202%20-%20Frontend%20Pages%20Dependency%20Mapping.png)
- [Activity 3 - Client and Server Code Analysis.png](Code0%20Activities/Activity%203%20-%20Client%20and%20Server%20Code%20Analysis.png)

---

## 9. AI Development Experience – Code0

During development in VS Code, the **[Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** (`frigga.code0`) was used as an AI coding assistant alongside manual code inspection and automated testing.

### How Code0 Assisted
- **Understanding the existing codebase:** Summarized folder layout, Express route mounting, and Mongoose model relationships across `server/` and `client/`.
- **Tracing application workflows:** Mapped multi-step flows (such as ride creation, join requests, and atomic seat updates) from React pages through Axios to Express controllers.
- **Analyzing frontend-backend communication:** Checked endpoint URLs, request payloads, and response shapes between `client/src/pages/` and `server/routes/`.
- **Identifying missing test cases:** Highlighted edge cases such as concurrent seat acceptance, duplicate active request prevention, and non-creator authorization checks.
- **Debugging and validating implementation:** Assisted with diagnosing environment/test failures (e.g., missing `JWT_SECRET`, Atlas IP whitelist errors, and UI selector collisions) before re-running the test suites.

### AI Assistance vs. Independent Verification
All Code0-generated suggestions and explanations were treated as starting points and **independently verified** by inspecting the actual source files, checking API contracts and database indexes, and running the full Jest/Supertest and Vitest/RTL test suites plus Vite production builds.

---

## 10. Specific Code0 Development Activities

| Activity | What Code0 Helped With | Independent Verification | Outcome | Evidence |
|---|---|---|---|---|
| **1. Codebase Understanding** | Analyzing project structure and dependencies | Inspected actual `package.json`, `server.js`, models, and React components | Clear understanding of full-stack architecture | [Activity 1 - Project Architecture.png](Code0%20Activities/Activity%201%20-%20Project%20Architecture.png) |
| **2. Feature Mapping** | Tracing the ride creation and page dependency workflows | Followed `RideForm.jsx`, `CreateRidePage.jsx`, `api.js`, `rideRoutes.js`, and `rideController.js` | Verified end-to-end ride creation and page routing | [Activity 2 - Frontend Pages Dependency Mapping.png](Code0%20Activities/Activity%202%20-%20Frontend%20Pages%20Dependency%20Mapping.png) |
| **3. API Communication Analysis** | Understanding frontend-backend communication and dependencies | Inspected Axios interceptors, route handlers, controllers, and live network requests | Verified request/response contracts and auth headers | [Activity 3 - Client and Server Code Analysis.png](Code0%20Activities/Activity%203%20-%20Client%20and%20Server%20Code%20Analysis.png) |
| **4. Test Case Identification** | Identifying missing test cases and edge cases | Compared suggestions against existing tests and executed Jest & Vitest suites | Added concurrency, ownership, privacy, and edge-case tests | *Pending screenshot capture* |
| **5. Debugging and Validation** | Assisting with error analysis and debugging | Reproduced issues (`JWT_SECRET`, Atlas IP access, selector collisions), applied fixes, and reran tests | Verified passing builds and 43/43 automated tests | *Pending screenshot capture* |

---

## 11. Testing

### Automated Test Suites

| Suite | Framework | Command | Verified Result |
|---|---|---|---|
| **Backend API & DB Tests** | Jest + Supertest (against isolated `autopool_test` DB on MongoDB Atlas) | `cd server; npm test` | **5/5 suites, 23/23 tests passed** |
| **Frontend UI & Integration Tests** | Vitest + React Testing Library (`jsdom`, mocked Axios `api.js`) | `cd client; npm test` | **5/5 files, 20/20 tests passed** |
| **Frontend Production Build** | Vite (`vite build`) | `cd client; npm run build` | **Passed** |

- **Backend Test Files:** `server/tests/auth.test.js` (8), `server/tests/rides.test.js` (5), `server/tests/requests.test.js` (4, including concurrent seat acceptance), `server/tests/notifications.test.js` (3), `server/tests/e2e_security.test.js` (3).
- **Frontend Test Files:** `client/src/tests/auth.test.jsx` (6), `client/src/tests/rides.test.jsx` (4), `client/src/tests/requests.test.jsx` (3), `client/src/tests/notifications.test.jsx` (3), `client/src/tests/e2e_edge_cases.test.jsx` (4).
- **Manual Testing:** Local browser testing was performed with `server` (`npm run dev` on port `5000`) and `client` (`npm run dev` on port `5173`) connected to MongoDB Atlas, alongside production startup verification (`GET /api/health` returning `200`).
- **Readiness Report:** [documents/PHASE_7_DEPLOYMENT_READINESS_REPORT.md](documents/PHASE_7_DEPLOYMENT_READINESS_REPORT.md)

---

## 12. Known Limitations and Future Improvements

### Known Limitations
- **Profile UI Page:** Backend endpoints (`GET /api/auth/me`, `PATCH /api/users/me`, `PATCH /api/users/me/password`) are implemented and tested, but a dedicated frontend `/profile` page has not been added yet.
- **Notification Delivery:** Notifications are fetched on page/bell load and dropdown open rather than pushed in real time via WebSockets; SMS, email, and push notifications are not implemented.
- **Frontend Test Mocking:** Vitest tests mock `client/src/services/api.js` rather than hitting a live backend server.
- **Deployment Pending:** Hosting configuration for Vercel (including `client/vercel.json` SPA rewrite) and Render is documented in [PHASE_7_DEPLOYMENT_READINESS_REPORT.md](documents/PHASE_7_DEPLOYMENT_READINESS_REPORT.md) but not yet deployed.

### Future Improvements
- Add a dedicated **My Profile** (`/profile`) page connected to `/api/users/me` and `/api/users/me/password`.
- Add real-time WebSocket/SSE updates for notifications and seat availability.
- Add optional campus email domain enforcement (`ALLOWED_EMAIL_DOMAIN`) in production.
- Add map/route preview or UPI fare-split links if required in future versions.

---

## 13. Author and Project Information

- **Developer:** `<YOUR_NAME>`
- **Assessment:** Frigga Cloud Software Developer Intern – MERN Stack Assessment
- **GitHub Repository:** `<YOUR_GITHUB_REPOSITORY_URL>`
- **Live Demo URL:** `<LIVE_DEMO_URL_PENDING_DEPLOYMENT>`
