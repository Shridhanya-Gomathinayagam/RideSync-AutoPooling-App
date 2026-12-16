# Phase 7 – Deployment Readiness Report

**Project:** AutoPool (RideSync-AutoPool)  
**Target Stack:** React + Vite (Vercel) · Node.js + Express (Render) · MongoDB Atlas  
**Decision:** **GO WITH WARNINGS** *(Ready to deploy once the required environment variables and Vercel SPA rewrite are configured)*

---

## 1. Checks Performed & Evidence

| Area | Check | Result | Evidence / Notes |
|---|---|---|---|
| **Backend Production Startup** | Started Express with `NODE_ENV=production` + Atlas connection | **PASS** | `MongoDB connected: ac-tfxtcxd-shard-00-00.vv0v5qg.mongodb.net`; `GET /api/health` returned `200` with `"status":"ok","database":"connected"` |
| **Production Error Handling** | Probed unknown route `GET /api/missing` in `NODE_ENV=production` | **PASS** | Returned `404 {"message":"Not Found - /api/missing"}` with **no stack trace** exposed |
| **Frontend Production Build** | Ran `npm run build` (`vite build`) in `client/` | **PASS** | Built `client/dist/` cleanly |
| **Automated Test Suites** | Phase 6 regression results (`server` + `client`) | **PASS** | Backend Jest: **23/23 passed** (5 suites); Frontend Vitest: **20/20 passed** (5 files) |
| **Secret & Git Hygiene** | Inspected `.gitignore`, `.env.example` files, and `.git` | **PASS (with note)** | `.env`, `client/.env`, `server/.env`, `node_modules/`, and `client/dist/` are ignored in `.gitignore`; no secrets in `.env.example` or source code |
| **Local `JWT_SECRET` Check** | Checked `Boolean(process.env.JWT_SECRET)` on `server/.env` | **WARN** | `JWT_CONFIGURED false` in local `server/.env` (tests set a test secret; `generateToken.js` throws if `JWT_SECRET` is unset) |

---

## 2. Security Verification

- **CORS:** `server/server.js` restricts origin to `process.env.CLIENT_URL || 'http://localhost:5173'` with `credentials: true`.
- **Authentication & Passwords:** Passwords are hashed with `bcryptjs` (cost 10); `User` schema sets `passwordHash` to `select: false` and strips it in `toJSON`. `generateToken.js` requires `process.env.JWT_SECRET` (no hardcoded fallback secret).
- **Privacy:** Student `phone` numbers are excluded from ride and request projections (`name studentId` only); `autoPhone` is only accessible behind `protect` JWT middleware.
- **Error Handling:** `errorMiddleware.js` normalizes Mongoose `CastError` (`400`), `ValidationError` (`400`), and duplicate key `11000` (`409`), and omits `stack` outside `NODE_ENV=development`.
- **Atlas Network Access:** Currently configured with `0.0.0.0/0` (compatible with Render's dynamic outbound IPs).

---

## 3. Hosting Compatibility (Vercel + Render + MongoDB Atlas)

### Backend (Render Web Service)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start` (`node server.js`)
- **Health Check Path:** `/api/health`
- **Required Render Environment Variables:**
  - `NODE_ENV=production`
  - `MONGO_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `JWT_EXPIRES_IN=7d`
  - `CLIENT_URL=https://<your-vercel-app>.vercel.app` *(exact origin, no trailing slash)*

### Frontend (Vercel)
- **Root Directory:** `client`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Required Vercel Environment Variables:**
  - `VITE_API_URL=https://<your-render-service>.onrender.com/api`

---

## 4. Issues Discovered & Required Manual Configuration

1. **Missing Vercel SPA Rewrite (`client/vercel.json`):**
   - `App.jsx` uses `BrowserRouter`. Without a rewrite rule in Vercel, refreshing or opening nested routes (e.g., `/dashboard`, `/rides/:id`) directly on Vercel will return a `404`.
   - **Action:** Add `client/vercel.json` with:
     ```json
     {
       "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
     }
     ```
2. **`JWT_SECRET` Missing in Local `server/.env`:**
   - `JWT_CONFIGURED` evaluated to `false` when loading `server/.env`. Ensure `JWT_SECRET` is set both in local `server/.env` and in Render's environment variables before starting/testing auth flows.
3. **Git Repository Not Initialized:**
   - `.git` is not present in the workspace root. Initialize Git and push to GitHub/GitLab before connecting Vercel and Render auto-deploys.
4. **Render Free-Tier Cold Starts (Platform Behavior):**
   - If using Render's free tier, the backend spins down after inactivity; the first request after idle may take 30–50 seconds.

---

## 5. Outstanding Blockers

- **Technical / Code Blockers:** None.
- **Deployment Prerequisites (User Action):** Set the Render/Vercel environment variables above, add `client/vercel.json` for SPA routing, and push the repo to your Git provider.

---

## 6. Final Decision: **GO WITH WARNINGS**

The application codebase, tests (43/43 passing), production build, Atlas connectivity, and security controls are verified and ready. Complete the manual hosting configuration items in Section 4 during deployment.
