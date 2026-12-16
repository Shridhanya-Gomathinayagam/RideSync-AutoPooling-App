# AutoPool

A college-based auto-pooling web application that helps students travelling in similar directions at similar times share an auto and split the estimated fare.

## Project Status

**Phase 1 – Project Foundation** is complete (React + Vite + Tailwind frontend, Express + Mongoose backend, centralized error handling, and `/api/health` endpoint). Feature milestones (authentication, rides, join requests, notifications) are planned and documented in [AutoPool_Implementation_Plan.md](documents/AutoPool_Implementation_Plan.md).

## Problem Statement & Objectives

College students commuting to and from campus often take separate autos along overlapping routes. AutoPool connects students from the same college so a student can post an auto ride, other students can request to join with their own pickup/drop-off points, and the ride creator can accept or reject requests while splitting the estimated fare fairly.

## Planned Key Features

- Student registration and JWT authentication
- Browse, search, and filter available rides
- Create and manage auto rides with automatic seat and estimated fare-per-person calculation
- Request to join rides with custom pickup/drop-off locations
- Creator approval workflow with atomic seat reservation
- In-app notifications for ride and request updates

## Technology Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, JavaScript, MongoDB Atlas, Mongoose
- **Security & Validation:** JWT, bcryptjs, express-validator, dotenv *(planned in Phase 2)*
- **Testing:** Jest + Supertest (backend), Vitest + React Testing Library (frontend)

## Project Structure

```text
Frigga/
├── client/                 # React + Vite + Tailwind CSS frontend
├── server/                 # Node.js + Express + Mongoose backend
├── documents/              # Implementation plan and phase notes
├── .gitignore
└── README.md
```

## Local Setup

### Prerequisites
- Node.js v18+ (tested with v22.14.0)
- npm v9+ (tested with 10.9.2)
- MongoDB Atlas connection string

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit .env and set MONGO_URI to your MongoDB Atlas connection string
npm run dev
```

### Frontend Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

### `server/.env`
- `PORT` – Backend server port (default: `5000`)
- `MONGO_URI` – MongoDB Atlas connection string
- `CLIENT_URL` – Allowed frontend origin for CORS (default: `http://localhost:5173`)

### `client/.env`
- `VITE_API_URL` – Backend API base URL (default: `http://localhost:5000/api`)
