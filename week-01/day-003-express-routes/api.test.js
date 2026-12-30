import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from './server.js';

function startTempServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'day003-api-'));
  const dbFile = path.join(dir, 'test.db');
  const app = createApp(dbFile);
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const db = new DatabaseSync(dbFile);

  const close = () =>
    new Promise((resolve) => {
      db.close();
      server.close(() => {
        fs.rmSync(dir, { recursive: true, force: true });
        resolve();
      });
    });

  return { baseUrl, db, close };
}

test('12 API responses match stored SQLite rows', async () => {
  const { baseUrl, db, close } = startTempServer();
const getRows = () =>
  db
    .prepare('SELECT id, title, status, created_at, version FROM tasks ORDER BY id')
    .all()
    .map((row) => ({ ...row }));


  try {
    // 1. Initial empty list
    let res = await fetch(`${baseUrl}/tasks`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), getRows());

    // 2. Reject whitespace title (no row inserted)
    res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(res.status, 400);
    assert.equal(getRows().length, 0);

    // 3. Reject invalid status on create (no row inserted)
    res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Bad state task', status: 'Archived' }),
    });
    assert.equal(res.status, 400);
    assert.equal(getRows().length, 0);

    // 4. Create first duplicate-title task
    res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Draft landing page' }),
    });
    assert.equal(res.status, 201);
    const t1 = await res.json();
    assert.equal(getRows()[0].id, t1.id);
    assert.equal(getRows()[0].version, 1);

    // 5. Create second duplicate-title task
    res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Draft landing page' }),
    });
    assert.equal(res.status, 201);
    const t2 = await res.json();
    assert.notEqual(t1.id, t2.id);
    assert.equal(getRows().length, 2);

    // 6. Detail route for existing task matches DB row
    res = await fetch(`${baseUrl}/tasks/${t1.id}`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), getRows().find((r) => r.id === t1.id));

    // 7. Detail route for missing ID returns 404
    res = await fetch(`${baseUrl}/tasks/99`);
    assert.equal(res.status, 404);
    assert.equal(getRows().length, 2);

    // 8. Detail route for non-numeric ID returns 400
    res = await fetch(`${baseUrl}/tasks/abc`);
    assert.equal(res.status, 400);

    // 9. Valid PATCH updates ONLY t1 (t2 stays unchanged)
    res = await fetch(`${baseUrl}/tasks/${t1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'In progress', version: 1 }),
    });
    assert.equal(res.status, 200);
    const updated1 = await res.json();
    assert.equal(updated1.version, 2);
    assert.equal(getRows().find((r) => r.id === t1.id).status, 'In progress');
    assert.equal(getRows().find((r) => r.id === t2.id).status, 'To do');
    assert.equal(getRows().find((r) => r.id === t2.id).version, 1);

    // 10. Stale PATCH returns 409 with current DB row
    res = await fetch(`${baseUrl}/tasks/${t1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Done', version: 1 }),
    });
    assert.equal(res.status, 409);
    const conflictBody = await res.json();
    assert.deepEqual(conflictBody.current, getRows().find((r) => r.id === t1.id));

    // 11. Invalid status on PATCH returns 400 (no DB change)
    res = await fetch(`${baseUrl}/tasks/${t2.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'InvalidState', version: 1 }),
    });
    assert.equal(res.status, 400);
    assert.equal(getRows().find((r) => r.id === t2.id).status, 'To do');

    // 12. PATCH unknown ID returns 404 (no DB change)
    res = await fetch(`${baseUrl}/tasks/99`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Done', version: 1 }),
    });
    assert.equal(res.status, 404);
    assert.equal(getRows().length, 2);
  } finally {
    await close();
  }
});
