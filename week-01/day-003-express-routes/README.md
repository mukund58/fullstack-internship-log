# Week 01 / Day 003: Connect Express Routes

**Date:** 30-12-2026  
**Intern:** Mukund Parmar  
**Stack:** Node.js `v26.13.1`, Express, `node:sqlite` (`DatabaseSync`, `WAL`, `STRICT`), React + Vite

![screenshots](./docs/image%20copy.png)

## What Changed Today
- Copied `week-01/day-002-sqlite-persistence/` to `week-01/day-003-express-routes/` (Day 002 kept untouched as the control copy).
- Added `GET /tasks/:id` in `server.js`:
  - Invalid/non-integer ID → `400 Bad Request` (`{"error":"Invalid Task ID"}`)
  - Missing ID → `404 Not Found` (`{"error":"Unknown Task ID"}`)
  - Existing ID → `200 OK` with the full task object
- Added `api.test.js` (Independent Challenge B) running 12 HTTP requests against a temporary SQLite DB and comparing responses directly to stored rows (`{ ...row }` spread to handle `node:sqlite` null-prototype objects).

## Route & `curl` Verification Summary
| Request | Expected | Actual |
| --- | --- | --- |
| `POST /tasks` `{"title":"   "}` | `400` | `400` `{"error":"blank title"}` |
| `GET /tasks/99` | `404` | `404` `{"error":"Unknown Task ID"}` |
| `POST /tasks` `{"title":"Draft landing page"}` | `201` | `201` (`id: 6`, `version: 1`) |
| `GET /tasks/1` | `200` | `200` (`status: "Done"`, `version: 11`) |
| `PATCH /tasks/1` (`version: 1`, stale) | `409` | `409` returning `current` (`version: 11`) |
| `PATCH /tasks/1` (`version: 11`) | `200` | `200` (`status: "In progress"`, `version: 12`) |
| `GET /tasks` vs `GET /tasks/1` | Match | Matched (`id: 1` at `v12`; duplicate rows `3–6` untouched at `v1`) |

## Evidence: Commands & Terminal Outputs

### 1. `curl` API Route Checks

#### Blank Title (`400 Bad Request`)
```bash
curl -i -X POST http://localhost:3001/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"   "}'

```

```text
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 23
ETag: W/"17-w6IThfaHLPiX8fSMQvSs2e/ahyE"
Date: Wed, 30 Dec 2026 10:26:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"blank title"}

```

#### Unknown Task ID (`404 Not Found`)

```bash
curl -i http://localhost:3001/tasks/99

```

```text
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-blxVMjc0CyB7VOQiK/9PHBELn2s"
Date: Wed, 30 Dec 2026 10:26:46 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unknown Task ID"}

```

#### Create Task (`201 Created`)

```bash
curl -i -X POST http://localhost:3001/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Draft landing page"}'

```

```text
HTTP/1.1 201 Created
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 161
ETag: W/"a1-3OynMzqkFmhc1dCjrCH7Q8ycoOI"
Date: Wed, 30 Dec 2026 10:26:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":6,"title":"Draft landing page","status":"To do","created_at":"2026-12-30T10:26:54.865Z","version":1,"message":"The NewTask has been created successfully"}

```

#### Detail Route (`200 OK`)

```bash
curl -i http://localhost:3001/tasks/1

```

```text
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 106
ETag: W/"6a-PVUYhR8OyPkLI+rvzu8l9svhvQY"
Date: Wed, 30 Dec 2026 10:27:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Draft landing page","status":"Done","created_at":"2026-12-29T10:21:47.323Z","version":11}

```

#### Stale `PATCH` Conflict (`409 Conflict`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"In progress","version":1}'

```

```text
HTTP/1.1 409 Conflict
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 145
ETag: W/"91-9ckhnAvlINBuw4C+zPKFazdIAas"
Date: Wed, 30 Dec 2026 10:27:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"version Conflict","current":{"id":1,"title":"Draft landing page","status":"Done","created_at":"2026-12-29T10:21:47.323Z","version":11}}

```

#### Valid `PATCH` Update (`200 OK`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"In progress","version":11}'

```

```text
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 164
ETag: W/"a4-lcrr9+667f8fXL21fS48PvM+buo"
Date: Wed, 30 Dec 2026 10:27:49 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Draft landing page","status":"In progress","created_at":"2026-12-29T10:21:47.323Z","version":12,"message":"The Task has been updated successfully"}

```

#### Compare List vs. Detail

```bash
curl -s http://localhost:3001/tasks
curl -s http://localhost:3001/tasks/1

```

```text
[{"id":1,"title":"Draft landing page","status":"In progress","created_at":"2026-12-29T10:21:47.323Z","version":12},{"id":2,"title":"First update","status":"To do","created_at":"2026-12-29T12:26:28.456Z","version":1},{"id":3,"title":"Draft landing page","status":"To do","created_at":"2026-12-30T06:39:23.785Z","version":1},{"id":4,"title":"Draft landing page","status":"To do","created_at":"2026-12-30T06:39:35.828Z","version":1},{"id":5,"title":"Draft landing page","status":"To do","created_at":"2026-12-30T10:26:17.432Z","version":1},{"id":6,"title":"Draft landing page","status":"To do","created_at":"2026-12-30T10:26:54.865Z","version":1}]{"id":1,"title":"Draft landing page","status":"In progress","created_at":"2026-12-29T10:21:47.323Z","version":12}

```

### 2. Automated API Test Suite (Independent Challenge B)

```bash
node --test api.test.js

```

```text
✔ 12 API responses match stored SQLite rows (62.005909ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 157.425054

```

### 3. Task 03 — Failure & Recovery (In-Memory Copy)

```bash
node -e "
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, status TEXT, version INTEGER DEFAULT 1) STRICT');
db.prepare('INSERT INTO tasks (title, status) VALUES (?, ?)').run('Draft landing page', 'To do');
db.prepare('INSERT INTO tasks (title, status) VALUES (?, ?)').run('Draft landing page', 'To do');

// Faulty update (matching by title instead of id)
const bad = db.prepare('UPDATE tasks SET status = ?, version = version + 1 WHERE title = ?').run('Done', 'Draft landing page');
console.log('Faulty WHERE title = ? -> changes:', bad.changes);
console.table(db.prepare('SELECT * FROM tasks').all());

// Reset and apply fix (matching by id and version)
db.exec(\"UPDATE tasks SET status = 'To do', version = 1\");
const good = db.prepare('UPDATE tasks SET status = ?, version = version + 1 WHERE id = ? AND version = ?').run('Done', 1, 1);
console.log('Fixed WHERE id = ? AND version = ? -> changes:', good.changes);
console.table(db.prepare('SELECT * FROM tasks').all());
"

```

```text
Faulty WHERE title = ? -> changes: 2
┌─────────┬────┬──────────────────────┬────────┬─────────┐
│ (index) │ id │ title                │ status │ version │
├─────────┼────┼──────────────────────┼────────┼─────────┤
│ 0       │ 1  │ 'Draft landing page' │ 'Done' │ 2       │
│ 1       │ 2  │ 'Draft landing page' │ 'Done' │ 2       │
└─────────┴────┴──────────────────────┴────────┴─────────┘
Fixed WHERE id = ? AND version = ? -> changes: 1
┌─────────┬────┬──────────────────────┬─────────┬─────────┐
│ (index) │ id │ title                │ status  │ version │
├─────────┼────┼──────────────────────┼─────────┼─────────┤
│ 0       │ 1  │ 'Draft landing page' │ 'Done'  │ 2       │
│ 1       │ 2  │ 'Draft landing page' │ 'To do' │ 1       │
└─────────┴────┴──────────────────────┴─────────┴─────────┘

```

### 4. Task 04 — Day 002 Regression Check

```bash
node --test store.test.js

```

```text
✔ store.test.js (73.132051ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 81.182592

```

```

```