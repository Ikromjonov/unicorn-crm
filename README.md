# 🦄 Unicorn CRM Platform

Premium CRM/LMS platform built for hackathon — modern, realtime, professional.

## Features
- **3 Roles:** Admin, Mentor, Student
- **Dashboard:** Animated charts, stats, leaderboard
- **Attendance System:** QR/Manual, realtime tracking
- **Rating System:** Transparent scoring, leaderboard
- **Feedback System:** Mentor-to-student communication
- **Realtime:** Socket.IO notifications & updates
- **Premium UI:** Glassmorphism, animations, dark theme

## Quick Start

```bash
npm install
npm start
```

Server runs on `http://localhost:3000`

## Demo Accounts

| Role    | Username      | Password   |
|---------|--------------|------------|
| Admin   | admin        | admin123   |
| Mentor  | mentor1      | mentor123  |
| Student | aziz.karimov | student123 |

## Tech Stack
- Express.js + better-sqlite3
- Socket.IO (realtime)
- JWT + bcrypt (auth)
- Chart.js (analytics)
- Vanilla JS (SPA frontend)

## API Endpoints
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/me` - Current user
- `GET /api/users` - List users
- `PATCH /api/users/:id/status` - Approve/Block
- `POST /api/attendance` - Mark attendance
- `GET /api/attendance` - Get records
- `POST /api/ratings` - Add rating
- `GET /api/ratings/leaderboard` - Leaderboard
- `POST /api/feedbacks` - Send feedback
- `GET /api/analytics/dashboard` - Dashboard stats

## Project Structure
```
/unicorn-crm
  /public        - Frontend (HTML/CSS/JS)
  /database      - SQLite database
  /routes        - API routes
  /middleware     - Auth middleware
  server.js      - Main server
```
