# Day 001 — Define a Task Contract

**Week 01 / Day 001** | **Full Stack** | **28-12-2026**

![Screenshot of the app](./docs/image.png)

A persistent task board built with **Node.js, Express, SQLite (`better-sqlite3`), and React (Vite)**. Every update is driven by the database-assigned record `id`—never list position—so duplicate titles and reversed orders never move the wrong card.

## Task Contract

| Field | Set by | Rule |
| --- | --- | --- |
| `id` | Database | Unique integer (`PRIMARY KEY AUTOINCREMENT`), never edited |
| `title` | User | Required after trimming spaces |
| `status` | Server, then user | `"To do"`, `"In progress"`, or `"Done"` |
| `created_at` | Server | ISO 8601 timestamp, never edited |

## Project Structure

```text
day-001-task-contract/
├── client/                  # React + Vite frontend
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
│   ├── screenshots/
│   ├── test-outputs.txt
│   └── Full-Stack-D001-MukundParmar.pdf
├── contract.js
├── contract.test.js
├── server.js
├── start.js
├── package.json
└── README.md

```

## Install

```bash
# Backend dependencies
npm install

# Frontend dependencies
cd client && npm install && cd ..

```

## Run

### 1. Run contract unit tests

```bash
node --test contract.test.js

```

### 2. Start the backend API (port `3001`)

```bash
node start.js

```

The SQLite database file (`task.db`) is created automatically on startup and persists across restarts.

### 3. Start the React frontend (in a second terminal)

```bash
cd client && npm run dev

```

Open the local URL printed by Vite (default: `http://localhost:5173`).

## API Endpoints

| Method | Endpoint | Success | Error |
| --- | --- | --- | --- |
| `GET` | `/tasks` | `200` + task list | `500` server error |
| `POST` | `/tasks` | `201` + created task | `400` blank title |
| `PATCH` | `/tasks/:id` | `200` + updated task | `400` bad status, `404` unknown ID |

## Test Results

| Test and input | Expected result | Actual / pass |
| --- | --- | --- |
| POST the same title twice | 201 twice, two different IDs | `201 Created` twice (`id: 3`, `id: 4`) — Pass |
| POST a title of spaces | 400, no new row | `400 Bad Request`, no row added — Pass |
| PATCH status Later | 400, row unchanged | `400 Bad Request`, row unchanged — Pass |
| PATCH ID 99 | 404 | `404 Not Found` — Pass |
| Restart the server, then GET | Same tasks | `200 OK`, persisted tasks returned — Pass |

## Request & Response Samples (`curl`)

### 1. POST the same title twice (expect `201` twice, different IDs)

```bash
curl -i -X POST http://localhost:3001/tasks -H "Content-Type: application/json" -d '{"title":"Draft landing page"}'

```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 149
ETag: W/"95-YiAi3rbF4HYp/f7ChCECRRCDaqk"
Date: Mon, 28 Dec 2026 10:14:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":3,"title":"Draft landing page","status":"To do","created_at":"2026-12-28T10:14:24.616Z","message":"The New Task has been created successfully"}

```

```bash
curl -i -X POST http://localhost:3001/tasks -H "Content-Type: application/json" -d '{"title":"Draft landing page"}'

```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 149
ETag: W/"95-0XIQF7vGC+MvgCPQyzaxLphnu3Q"
Date: Mon, 28 Dec 2026 10:14:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":4,"title":"Draft landing page","status":"To do","created_at":"2026-12-28T10:14:41.379Z","message":"The New Task has been created successfully"}

```

### 2. POST a title of spaces (expect `400`)

```bash
curl -i -X POST http://localhost:3001/tasks -H "Content-Type: application/json" -d '{"title":"   "}'

```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 23
ETag: W/"17-w6IThfaHLPiX8fSMQvSs2e/ahyE"
Date: Mon, 28 Dec 2026 10:15:11 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"blank title"}

```

### 3. PATCH status `Later` (expect `400`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/1 -H "Content-Type: application/json" -d '{"status":"Later"}'

```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 22
ETag: W/"16-2kT8xELgHucAcKngVvPvw3L/of4"
Date: Mon, 28 Dec 2026 10:15:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Bad Status"}

```

### 4. PATCH ID `99` (expect `404`)

```bash
curl -i -X PATCH http://localhost:3001/tasks/99 -H "Content-Type: application/json" -d '{"status":"Done"}'

```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-/GpbVB+m8S8Jz5xMjRJXnjEhbNY"
Date: Mon, 28 Dec 2026 10:15:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Unkown Task ID"}

```

### 5. Restart the server, then GET (expect same tasks)

```bash
curl -i http://localhost:3001/tasks

```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 374
ETag: W/"176-5K9aZxNKloj3y2tX+6SXLWi+DLA"
Date: Mon, 28 Dec 2026 10:16:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":1,"title":"Build Express API","status":"In Progress","created_at":"2026-12-28 09:16:03"},{"id":2,"title":"Write curl tests","status":"To Do","created_at":"2026-12-28 09:16:33"},{"id":3,"title":"Draft landing page","status":"To do","created_at":"2026-12-28T10:14:24.616Z"},{"id":4,"title":"Draft landing page","status":"To do","created_at":"2026-12-28T10:14:41.379Z"}]

```

