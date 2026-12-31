# Week 01 / Day 004 — Render the board

**Date:** 31-12-2026  
**Intern:** Mukund Parmar  
**Program:** Lyrcon Solutions Full-Stack Internship  
**Tech Stack:** Node.js 24 (`node:sqlite`), Express, React (Vite), `node:test`

---

## Objective

Render the task board with explicit, non-ambiguous screen states (**Loading**, **Empty**, **Error + Retry**, and **Populated**), recover from an unavailable API without a full page refresh, and protect against stale out-of-order responses using `requestIdRef` (`useRef`).

Day 003 (`../day-003-express-routes`) is kept untouched as the control copy.

---

## What Changed

- **`client/src/App.jsx`:**
  - Separated `isLoading`, `loadError` (initial/retry fetch errors), mutation `error` (create/update/`409`), and empty-list states.
  - Lifted `fetchTasks()` out of `useEffect` and added a **Retry** button that clears `loadError` and recovers without a full page refresh.
  - Added `requestIdRef = useRef(0)` to drop stale responses and errors in `try`, `catch`, and `finally` so the newest request always wins.
- **`client/src/race.test.js`:** Added a 5-run unit test simulating out-of-order responses (`100ms` stale vs. `20ms` fresh).

---

## Screenshots & UI Evidence

### 1. Loading State (`docs/loading.png`)
Shown while `getTasks()` is in flight (captured with Slow 3G throttling in DevTools).

![Loading State](./docs/loading.png)

### 2. Empty State (`docs/empty.png`)
Shown when `getTasks()` succeeds with `0` tasks and no `loadError`.

![Empty State](./docs/empty.png)

### 3. Populated Task List (`docs/tasklist.png`)
Each card renders with `key={task.id}`, displaying its saved `id`, `title`, `status`, and `created_at`.

![Task List](./docs/tasklist.png)

### 4. Error & Retry Recovery (`docs/retry.png`)
Shown when the Express server is unavailable on initial load (without rendering `"Empty task list"`). Clicking **Retry** after restarting the server loads the board with no full page refresh.

![Retry State](./docs/retry.png)

### 5. Out-of-Order Race Condition Check (`docs/race.png`)
Live React + Express console proof across 5 overlapping races (StrictMode mount `#1/#2` + 4 **Simulate Race** clicks). Newer fast requests (`#2, #4, #6, #8, #10`) applied while delayed older requests (`#1, #3, #5, #7, #9`) were dropped as stale.

![Race Console Proof](./docs/race.png)

---

## Test Evidence

### Independent Challenge B — Out-of-Order Unit Simulation
```bash
node --test race.test.js
```
```text
Run 1: req1.applied=false, req2.applied=true, winner="Fresh run 1"
Run 2: req1.applied=false, req2.applied=true, winner="Fresh run 2"
Run 3: req1.applied=false, req2.applied=true, winner="Fresh run 3"
Run 4: req1.applied=false, req2.applied=true, winner="Fresh run 4"
Run 5: req1.applied=false, req2.applied=true, winner="Fresh run 5"
✔ newest response wins across 5 repeated out-of-order runs (510.056329ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ duration_ms 602.703208
```

### Task 03 — Duplicate-Title Fault & Guard Check (In-Memory Copy)
```text
FAULT CAUGHT: expected 1 row updated, got 2
FIX VERIFIED: exactly 1 row updated -> id 1
┌─────────┬────┬──────────────────────┬─────────┬─────────┐
│ (index) │ id │ title                │ status  │ version │
├─────────┼────┼──────────────────────┼─────────┼─────────┤
│ 0       │ 1  │ 'Draft landing page' │ 'Done'  │ 2       │
│ 1       │ 2  │ 'Draft landing page' │ 'To do' │ 1       │
└─────────┴────┴──────────────────────┴─────────┴─────────┘
```

### Task 04 — Day 003 Regression Checks
```bash
node --test api.test.js
node --test store.test.js
```
```text
✔ 12 API responses match stored SQLite rows (102.390501ms)
ℹ pass 1 | fail 0 | duration_ms 277.097272

✔ store.test.js (86.516106ms)
ℹ pass 1 | fail 0 | duration_ms 97.657171
```