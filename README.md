# SkillSwap+

**A peer-to-peer skill-exchange platform with a virtual credit economy — teach a skill to earn credits, spend credits to learn another. No money changes hands.**

🔗 **Live demo:** https://skill-switch-new-kw7i.vercel.app/

---

## Overview

SkillSwap+ replaces paywalled, one-directional online learning with a closed **credit economy** where every member is both a teacher and a learner. Members earn credits by teaching courses and spend them to enrol in others. Fairness is guaranteed by a **credit-escrow system**, teacher quality is ensured by an **AI-assisted audition pipeline**, and discovery is powered by **four machine-learning / NLP features**.

> The application source lives in the [`skill_switch-new/`](skill_switch-new) directory (`app/` = frontend, `server/` = backend).

## Key Features

- **Credit economy & escrow** — pay once to enrol in a course; credits are held in escrow and released to the mentor on completion, or refunded on cancellation. Every movement is recorded in a double-entry ledger.
- **Courses & live classes** — multi-class course bundles with embedded **Jitsi** video classrooms (screen-share, whiteboard).
- **Mentor audition pipeline** — apply → admin approval → auto-scheduled audition → learner ratings → **automatic promotion** to mentor (≥ 3 reviews, avg ≥ 4.0).
- **Assignments** — create, submit proof, grade, and a per-mentor **analysis panel**.
- **Community** — posts with an up-vote leaderboard.
- **Referrals**, **role-based dashboards**, and an **Admin console** (insights, mentor stats, candidate review).

## Machine Learning / AI

| Feature | Technique |
|---|---|
| **AI Match Score** | Content-based recommender — weighted scoring of goal alignment, skill-keyword overlap (Jaccard), mentor rating and demand; explainable 0–100 "% match". |
| **Smart Search** | Fuzzy matching (**Levenshtein** edit distance) + synonym-group expansion (typo- and synonym-tolerant search). |
| **Sentiment Analysis** | Lexicon-based NLP with negation and intensifier handling, applied to mentor feedback. |
| **Auto-Promotion** | Rule-based decision engine over aggregated audition ratings. |

## Tech Stack

- **Frontend:** Vite, Vanilla JavaScript (ES Modules), Tailwind CSS, custom hash-based SPA router + reactive store
- **Backend:** Node.js, Express.js (layered REST API), Mongoose
- **Database:** MongoDB Atlas (replica set → multi-document ACID transactions)
- **Auth & Security:** JWT access token + httpOnly refresh token, bcrypt, role-based access control, Joi validation, Helmet, CORS allow-list, rate limiting
- **Video:** Jitsi Meet · **Uploads:** Multer · **Testing:** Jest + Supertest
- **Deployment:** Vercel (frontend) · Render (backend) · MongoDB Atlas (database)

## Architecture

```
Browser (SPA)  →  Express REST API  →  MongoDB Atlas
                       │
   Routes → Middleware (auth · RBAC · validate) → Controllers → Services → Models
```

All credit movement is centralised in a single transactional credit service; balances can never go negative thanks to a guarded atomic update inside a MongoDB transaction.

## Running locally

**Backend** (from `skill_switch-new/server`)
```bash
npm install
npm run dev          # starts the API on port 5000
```

**Frontend** (from `skill_switch-new/app`)
```bash
npm install
npm run dev          # starts Vite on port 5173 (proxies /api → :5000)
```

A transaction-capable MongoDB (replica set or Atlas) is required. Configure `server/.env` with `MONGODB_URI` and the JWT secrets.

## Demo accounts

All accounts use the password **`demo1234`**:

| Role | Email |
|---|---|
| Learner | `aarav@skillswap.demo` |
| Mentor | `priya@skillswap.demo` |
| Mentor Candidate | `vikram@skillswap.demo` |
| Admin | `rohan@skillswap.demo` |

## License

Built as an Applied Science & Engineering Project. All rights reserved by the authors.
