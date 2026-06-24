# SkillSwap+ — Faculty Demo Guide

**Four ready-made accounts.** Password for all: **`demo1234`**
Login auto-detects the role and lands you on the right home screen.

| Role | Email | Lands on |
|---|---|---|
| 🎓 Learner | `aarav@skillswap.demo` | Dashboard |
| 🏅 Mentor | `priya@skillswap.demo` | Teaching dashboard |
| 🟡 Mentor Candidate | `vikram@skillswap.demo` | Dashboard (audition banner) |
| 🛠️ Admin | `rohan@skillswap.demo` | Admin console |

> ✅ All four verified end-to-end: `node scripts/smoke-demo.js` → **22/22 passed**.

> ⚠️ **Before demoing on the live site:** click **Manual Deploy** on Render so the
> latest backend (referral endpoint, join guards, course limit) is live. Vercel
> (frontend) auto-deploys. To reset all demo data: `cd server && npm run seed:demo`.

---

## 🎓 LEARNER — Aarav Sharma
*A student exploring design & frontend. Goals: React, Figma, Design, Watercolor.*

1. **Dashboard** — personalised greeting, live credit balance, "Recommended for you".
2. **Marketplace** — the AI showcase:
   - **AI Match badges** (`✦ 85%`) on every card → **click one → "Why this score?"** shows the weighted factors (goal alignment, skill overlap, mentor rating, demand).
   - **Smart Search** — type **`fotografy`** or **`coding`**; the rust hint shows the correction/synonym it matched.
   - **"Sort by AI match"** toggle re-ranks the cards live.
   - **Mentor Highlights** — 3 real mentors (Rohit 4.8★, Priya 4.7★, Sneha 4.6★).
   - **Mentor Auditions** — Vikram's free audition (see the audition flow below).
3. **My Courses** — enrolled in *Design Systems from Scratch*; past + upcoming classes, join the free class room when live.
4. **Assignments** — *"Build your token foundation"*: mark complete / upload proof.
5. **Community** — posts, upvotes, live Top-Performers leaderboard.
6. **Referral** — real code `AARAV-…`, copy + WhatsApp/Twitter/LinkedIn share (+50/+25 credits).

---

## 🏅 MENTOR — Priya Iyer
*Senior product designer. 2 live courses, 1180 lifetime credits earned.*

1. **Teaching dashboard** — **Mentor Insights**: lifetime credits, pending grading, per-course performance, recent earnings feed. Plus any **feedback notes from the admin** at the top.
2. **Courses grid** + "New Course" modal.
3. **Manage Course** — enrolled roster, add/remove classes, **Mark Course Complete** (releases escrow to the mentor), Assignments link.
4. **Assignments → Teaching tab** — create via drag-and-drop, per-assignment `X/Y submitted`, **Submissions drawer** with downloads, inline **grade** (Completed / Needs Revision).

---

## 🟡 MENTOR CANDIDATE — Vikram Joshi
*Data scientist mid-audition. Application approved → audition auto-scheduled.*

1. **Dashboard** — warm-yellow **audition banner**: countdown + prep checklist + "Open room".
2. His **audition session** (Python for Data Analysis) has 4 attendees and **2 of 3 ratings (avg 4.5)**.
3. **Auto-promotion rule:** one more rating of 4★+ (avg stays ≥4.0 across ≥3) **auto-promotes him to full Mentor** — no admin action needed.

### ⭐ The killer end-to-end flow
Log in as **Aarav** → Marketplace → **Mentor Auditions** → attend Vikram's session →
after it, the **rate-the-candidate** modal appears → give **5★** →
Vikram crosses the threshold and is **auto-promoted**. Log in as Vikram → now a **full Mentor**.

---

## 🛠️ ADMIN — Rohan Kapoor
*Platform steward. (Credit wallet hidden — admin is unlimited.)*

1. **Overview / Insights** — platform counts, credits in circulation vs escrow, 30-day signup chart, top mentors, top courses (CSS-only brutalist charts).
2. **Mentors tab** — per-mentor stat cards; **"+ Send feedback"** (8 standardised tags) and **"View notes"** history. The mentor sees these notes on their dashboard.
3. **Candidates tab** — Vikram's card with:
   - **AI sentiment** — each feedback comment tagged 😊/😐/😞, plus an aggregate **"Learner mood · AI"** bar.
   - **Auto-Promote Ready** badge + manual **Promote / Reject** override.
4. **Applications tab** — 2 pending (Kabir – Music, Diya – Public Speaking). **Approving sets role → candidate and auto-schedules their audition.**
5. **Demos tab** — create/manage free demo sessions.
6. **Manage Marketplace** — edit/delete any session.

---

## The AI / ML features to call out
| Feature | Where | Technique |
|---|---|---|
| **AI Match Score** | Marketplace badges + "Why?" modal | Content-based recommender (weighted signals) |
| **Smart Search** | Marketplace search box | Fuzzy matching (Levenshtein) + synonym expansion |
| **Sentiment analysis** | Admin → Candidates | Lexicon scorer w/ negation + intensifiers |
| **Auto-promotion** | Candidate → Mentor | Rule-based threshold on aggregated ratings |
