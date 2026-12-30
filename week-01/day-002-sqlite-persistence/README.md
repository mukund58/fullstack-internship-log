# Day 002 — Persist Tasks in SQLite

**Week 01 / Day 002** | **Full Stack** | **29-12-2026**

![ScreenShots](./docs/image.png)

A persistent task board upgraded from Day 001 to use Node's built-in **`node:sqlite` (`DatabaseSync`)**, a **`STRICT` table with `CHECK` constraints**, atomic transactions (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`), and **optimistic locking via a `version` column** so stale browser tabs cannot overwrite newer updates.

## Environment & SQLite Settings

| Setting | Value |
| --- | --- |
| Node.js version | `v26.13.1` (`engines`: `>=24.16.0`) |
| SQLite driver | `node:sqlite` (`DatabaseSync`) |
| Journal mode | `WAL` (`PRAGMA journal_mode = WAL;`) |
| Busy timeout | `2000` ms (`PRAGMA busy_timeout = 2000;`) |
| Synchronous mode | `2` (`FULL`) — stronger durability against power loss |

## Stored Schema (`STRICT`)

| Column | Type / Constraint | Rule |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique integer assigned by SQLite; deleted IDs are never reused |
| `title` | `TEXT NOT NULL CHECK (length(trim(title)) > 0)` | Trimmed in JS and checked in SQLite |
| `status` | `TEXT NOT NULL CHECK (status IN ('To do','In progress','Done'))` | Server defaults to `'To do'` |
| `created_at` | `TEXT NOT NULL` | ISO 8601 timestamp; never updated |
| `version` | `INTEGER NOT NULL DEFAULT 1` | Incremented by `+1` on every accepted update |

## Project Structure

```text
day-002-sqlite-persistence/
├── client/                  # React + Vite frontend (sends version, handles 409)
│   ├── src/
│   │   ├── api/taskApi.js
│   │   ├── components/
│   │   │   ├── ErrorBanner.jsx
│   │   │   ├── TaskCard.jsx
│   │   │   └── TaskForm.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── image.png
│   └── Full-Stack-D002-MukundParmar.pdf
├── contract.js
├── contract.test.js
├── store.js                 # openStore(), prepared statements, atomic seed()
├── store.test.js            # persistence, stale version, errcode 1555, rollback tests
├── server.js                # Express API with error code mapping & version checks
├── start.js
├── package.json
└── README.md

```

## Install & Run

```bash
# Install backend and frontend dependencies
npm install
cd client && npm install && cd ..

# Run store unit tests (creates and cleans up temp DB files)
node --test store.test.js

# Start backend API on port 3001
node start.js

# Start React frontend (in a second terminal)
cd client && npm run dev

```

Open the local URL printed by Vite (default: `http://localhost:5173`).

## API Endpoints & Failure Mapping

| Method | Endpoint | Success | Error Mapping |
| --- | --- | --- | --- |
| `GET` | `/tasks` | `200` + task list | `500` server fault |
| `POST` | `/tasks` | `201` + created task (`version: 1`) | `400` blank/whitespace title or bad status, `409` duplicate ID (`errcode 1555`), `503` locked (`errcode 5` / `SQLITE_BUSY`) |
| `PATCH` | `/tasks/:id` | `200` + updated task (`version + 1`) | `400` bad status, `404` unknown ID, `409` stale version (returns `current` row) |

## Test Results

| Test and input | Expected result | Actual / pass |
| --- | --- | --- |
| Seed three tasks, restart | Three IDs, same titles | `id: 1, 2, 3` persisted after closing & reopening `t.db` — Pass |
| Move ID 2, restart | Exactly one `In progress` | ID `2` stayed `In progress` (`version: 2`) — Pass |
| Insert ID 1 again, new title | Rejected (`1555`); old title stays | Threw `errcode: 1555`; ID `1` kept `"Draft landing page"` — Pass |
| Two `PATCH` with `version: 1` | `200`, then `409` | First returned `200` (`version: 2`); second returned `409 Conflict` with `current` row — Pass |
| `PATCH` ID `99` | `404` | `404 Not Found` (`{"error":"Unknown Task ID"}`) — Pass |
| Title of spaces, tabs or newlines | `400`, row count unchanged | `400 Bad Request` (`{"error":"blank title"}`) — Pass |
| Error after second seed insert | `0` rows after rollback | Threw `errcode: 275` (`CHECK` constraint); `all.all().length === 0` — Pass |

### `node --test store.test.js`

```text
✔ store.test.js (64.257285ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 73.874514

```

## Before-and-After Evidence

### 1. API Optimistic Locking & Error Checks

#### 1. Create a task (expect `201 Created`, `version: 1`)

```bash
curl -i -X POST http://localhost:3001/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Draft landing page"}'

```

**Initial row (`POST /tasks`):**

```json
HTTP/1.1 201 Created
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 161
ETag: W/"a1-YLg7ry+J1lcjfzknx7Yi2IIuDXA"
Date: Tue, 29 Dec 2026 10:21:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Draft landing page","status":"To do","created_at":"2026-12-29T10:21:47.323Z","version":1,"message":"The New Task has been created successfully"}
```

#### 2. First `PATCH` with `version: 1` (expect `200 OK`, `version: 2`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"In progress","version":1}'

```

**First `PATCH` (`version: 1` → `200 OK`):**

```json
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 163
ETag: W/"a3-oBY/k8BdM0wig7ecL01FWDPwJJ0"
Date: Tue, 29 Dec 2026 10:23:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Draft landing page","status":"In progress","created_at":"2026-12-29T10:21:47.323Z","version":2,"message":"The Task has been updated successfully"}

```

#### 3. Stale `PATCH` with `version: 1` (expect `409 Conflict` + current row)

```bash
curl -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"Done","version":1}'

```

**Stale `PATCH` (`version: 1` → `409 Conflict`):**

```json
HTTP/1.1 409 Conflict
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 151
ETag: W/"97-Iv9Pfhq44uqPVtVBDijIWDLhh50"
Date: Tue, 29 Dec 2026 10:24:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"version Conflict","current":{"id":1,"title":"Draft landing page","status":"In progress","created_at":"2026-12-29T10:21:47.323Z","version":2}}
```

#### 4. Unknown ID (expect `404 Not Found`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/99 \
  -H "Content-Type: application/json" \
  -d '{"status":"Done","version":1}'

```

```json
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-blxVMjc0CyB7VOQiK/9PHBELn2s"
Date: Tue, 29 Dec 2026 10:24:35 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unknown Task ID"}
```

#### 5. Title of spaces, tabs, or newlines (expect `400 Bad Request`)

```bash
curl -i -X POST http://localhost:3001/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"  \t\n  "}'

```

```json
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 23
ETag: W/"17-w6IThfaHLPiX8fSMQvSs2e/ahyE"
Date: Tue, 29 Dec 2026 10:24:50 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"blank title"}
```

### 2. Task 03 — Failure Investigation (`WHERE title = ?` vs `WHERE id = ? AND version = ?`)

**Before (initial seeded rows):**

| id | title | status | version |
| --- | --- | --- | --- |
| 1 | Draft landing page | To do | 1 |
| 2 | Review copy | To do | 1 |
| 3 | Draft landing page | To do | 1 |

**After buggy `WHERE title = ?` (`changes: 2` — both rows mutated):**

| id | title | status | version |
| --- | --- | --- | --- |
| 1 | Draft landing page | In progress | 2 |
| 2 | Review copy | To do | 1 |
| 3 | Draft landing page | In progress | 2 |

**After restored `WHERE id = ? AND version = ?` (`changes: 1` — only target row changed):**

| id | title | status | version |
| --- | --- | --- | --- |
| 1 | Draft landing page | In progress | 2 |
| 2 | Review copy | To do | 1 |
| 3 | Draft landing page | To do | 1 |

## Optimistic Concurrency Control & Race Condition Testing

### Objective

Test how simultaneous PATCH requests affect the same task and understand how optimistic concurrency control prevents lost updates.

### 1. Unsafe Implementation – Reproducing the Race Condition

Initially, the API performed the version check using a separate `SELECT` query, followed by an `UPDATE` query without a version condition.

This created a race condition because multiple requests could read the same version before either request updated the database.

**Test: Send two simultaneous requests with the same version.**

```bash
curl -s -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"Done","version":4}' &

curl -s -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"Done","version":4}' &

wait
```

**Observed result:**

| Request | HTTP Status | Returned Version |
|---|---|---|
| Request A | 200 OK | 5 |
| Request B | 200 OK | 6 |

Both requests succeeded even though they used the same expected version (`4`).

This demonstrated that the separate application-level version check was insufficient to prevent concurrent updates.

### 2. Demonstrating Lost Updates

To demonstrate the impact, two requests were sent with different status values but the same expected version.

```bash
curl -s -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"Done","version":6}' &

curl -s -i -X PATCH http://localhost:3001/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"To do","version":6}' &

wait
```

**Observed result:**

| Request | HTTP Status | Returned Version | Status |
|---|---|---|---|
| Request A | 200 OK | 7 | Done |
| Request B | 200 OK | 8 | To do |

Final database state:

- Status: `To do`
- Version: `8`

The second update overwrote the first update without detecting that it was based on stale data.

This demonstrated a **lost update problem** caused by the race condition.

### 3. Safe Implementation – Atomic Version Check

The issue was addressed by moving the version check into the SQL `UPDATE` statement.

```sql
UPDATE tasks
SET
    status = ?,
    version = version + 1
WHERE
    id = ?
    AND version = ?;
```

The application then checks the number of affected rows:

```javascript
if (result.changes === 0) {
    // Return 409 Conflict
}
```

The database performs the version comparison and update atomically.

Consequently:
- The first request with the expected version succeeds.
- The next request using the same stale version affects zero rows.
- The API returns `409 Conflict` instead of silently overwriting the previous update.

### Key Concepts Learned

- **Race Condition:** Multiple requests access and modify shared data concurrently.
- **TOCTOU:** A condition can become outdated between checking it and using it.
- **Lost Update:** One client's changes overwrite another client's changes.
- **Optimistic Concurrency Control:** Detect conflicting updates using version numbers.
- **Atomic SQL Operations:** Combine the version check and update into one database operation.
- **HTTP 409 Conflict:** Communicate that the client's expected resource version is stale.

**Conclusion:** Application-level checks alone cannot guarantee concurrency safety. Enforcing the expected version directly in the SQL `UPDATE` statement prevents stale requests from overwriting newer changes.
