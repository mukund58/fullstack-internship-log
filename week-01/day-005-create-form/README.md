# Week 01 / Day 005 — Create from the interface

**Date:** 01-01-2027  
**Intern:** Mukund Parmar  
**Program:** Lyrcon Solutions Full-Stack Internship  
**Topic:** Pending saves (labeled form, validation, double-submit lock, draft recovery)  
**Control copy:** `week-01/day-004-render-board/` (untouched)

## What Changed

- **`client/src/components/TaskForm.jsx`:**
  - Added a proper `<label htmlFor="task-title">` bound to the task title input.
  - Added inline trim validation to block empty or spaces-only submissions (`"Task title cannot be empty or spaces only."`).
  - Added an `isSubmitting` disabled **`Saving...`** button state plus a synchronous `submittingRef` (`useRef`) lock to prevent double-submit writes.
  - Clears the input only after the saved API response succeeds so drafts stay recoverable on failure.
- **`client/src/App.jsx`:**
  - Updated the form prop to `<TaskForm onCreateTask={handleCreateTask} />`.
  - Changed `catch` in `handleCreateTask` from `return err` to `throw err` so `TaskForm` keeps the draft intact if creation fails.
- **`tests/create-task.spec.js`:**
  - Added an automated Playwright browser test suite covering spaces-only validation, double-Enter submission during a 2-second delayed save, and draft preservation on API failure.

## Screenshots & UI Evidence

### 1. Spaces-Only Validation (`docs/spaceonly.png`)
![Spaces-only validation](./docs/spaceonly.png)  
Submitting spaces only displays the inline error `"Task title cannot be empty or spaces only."` without sending a `POST /tasks` request.

### 2. Pending Save State (`docs/saving.png`)
![Saving state](./docs/saving.png)  
With a temporary 2-second delay on `handleCreateTask`, the button switches to disabled **`Saving...`** while waiting for the API response, blocking duplicate submits.

### 3. Reversed Order & Duplicate Titles (`docs/reverse.png`)
![Reversed order](./docs/reverse.png)  
Reversed list view displaying duplicate `"Review Copy"` tasks (`id: 1` and `id: 2`) alongside their distinct database IDs, statuses, and `created_at` timestamps.

## Challenge B — Automated Browser Check (Playwright)

Ran against Express (`http://localhost:3001`) and Vite (`http://localhost:5173`) on **Chromium** and **Firefox**:

```bash
npx playwright test tests/create-task.spec.js --project=chromium --project=firefox

```

```text
Running 6 tests using 6 workers
  6 passed (7.6s)

```

![scrrenshots](./docs/playwright.png)

| Test Case | Chromium | Firefox |
| --- | --- | --- |
| `blocks spaces-only title without sending POST` | Pass (389ms) | Pass (1.2s) |
| `double Enter during 2s delayed save creates only one task` | Pass (4.9s) | Pass (5.7s) |
| `keeps draft intact when POST fails` | Pass (405ms) | Pass (1.3s) |

*(Note: WebKit was skipped due to missing system OS libraries `libicu74` and `libxml2`.)*

## Stage 5 — Duplicate Title Verification (`GET /tasks`)

```bash
curl -s http://localhost:3001/tasks | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.table(d.filter(t => t.title === 'Review Copy'));"

```

```text
┌─────────┬────┬───────────────┬─────────┬────────────────────────────┬─────────┐
│ (index) │ id │ title         │ status  │ created_at                 │ version │
├─────────┼────┼───────────────┼─────────┼────────────────────────────┼─────────┤
│ 0       │ 1  │ 'Review Copy' │ 'To do' │ '2026-12-31T06:20:09.713Z' │ 1       │
│ 1       │ 2  │ 'Review Copy' │ 'Done'  │ '2026-12-31T06:20:16.103Z' │ 2       │
└─────────┴────┴───────────────┴─────────┴────────────────────────────┴─────────┘

```

## Task 03 — Recovery Comparison (In-Memory SQLite Copy)

```text
Option A (delete+recreate): lost original IDs 1 & 2, new id = 3
Option B (id+version): changes = 1 -> preserves IDs, created_at, and row 2
┌─────────┬────┬───────────────┬───────────────┬─────────┬────────────────────────────┐
│ (index) │ id │ title         │ status        │ version │ created_at                 │
├─────────┼────┼───────────────┼───────────────┼─────────┼────────────────────────────┤
│ 0       │ 1  │ 'Review Copy' │ 'In progress' │ 2       │ '2026-12-31T06:20:09.713Z' │
│ 1       │ 2  │ 'Review Copy' │ 'Done'        │ 1       │ '2026-12-31T06:20:16.103Z' │
└─────────┴────┴───────────────┴───────────────┴─────────┴────────────────────────────┘

```

## Task 04 — Day 004 Regression Checks

```bash
node --test api.test.js
node --test store.test.js

```

```text
✔ 12 API responses match stored SQLite rows (62.148032ms)
ℹ tests 1 | pass 1 | fail 0 | duration_ms 171.410137

✔ store.test.js (101.146766ms)
ℹ tests 1 | pass 1 | fail 0 | duration_ms 108.659578

```

