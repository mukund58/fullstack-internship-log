import { DatabaseSync } from "node:sqlite";
export function openStore(file) {
	const db = new DatabaseSync(file);
	db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 2000;
		CREATE TABLE IF NOT EXISTS tasks (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		title TEXT NOT NULL CHECK (length(trim(title)) > 0),
		status TEXT NOT NULL CHECK (status IN ('To do','In progress','Done')),
		created_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1) STRICT;`);
	
	const add = db.prepare(
		"INSERT INTO tasks (id, title, status, created_at) VALUES (?, ?, ?, ?)");
	
	const move = db.prepare(`UPDATE tasks SET status = ?, version = version + 1
		WHERE id = ? AND version = ?`);
	
	const all = db.prepare("SELECT * FROM tasks ORDER BY id");
	
	return { db, add, move, all };
}

export function seed({ db, add }, titles) {
	db.exec("BEGIN IMMEDIATE");
	try {
		titles.forEach((t, i) =>
			add.run(i + 1, t.trim(), "To do", new Date().toISOString()));
		db.exec("COMMIT");
	} catch (e) { db.exec("ROLLBACK"); throw e; }
}
