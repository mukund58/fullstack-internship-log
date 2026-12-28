import express from 'express';
import Database from 'better-sqlite3';
import { STATES } from './contract.js';


export function createApp(dbFile = 'task.db') {

	const app = express();
	
	const db = new Database(dbFile);

	db.prepare(`
		CREATE TABLE IF NOT EXISTS tasks (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			title TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'To Do',
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		)
	`).run();

	app.use(express.json());
	app.get('/', (req, res) => {
		console.log('Health check endpoint hit');
		res.send("Server is healthy");
	});


	app.get('/tasks', (req, res) => {

		try {
			const tasks = db.prepare('SELECT * FROM tasks').all();
			res.json(tasks);
		} catch (error) {
			res.status(500).json({ error: 'server fault' });
		}
	});

	app.post('/tasks', (req, res) => {
		const { title, status } = req.body;

		const cleanTitle = title ? title.trim() : '';

		if (!cleanTitle || cleanTitle.length === 0) {
			return res.status(400).json({ error: 'blank title' })
		}
		try {			
			const createdAt = new Date().toISOString();
			const insert = db.prepare('INSERT INTO tasks (title, status,created_at) VALUES (?, ?,?)');

			const info = insert.run(cleanTitle, status || 'To do', createdAt);
			const taskStatus = status || 'To do';

			res.status(201).json({
				id: info.lastInsertRowid,
				title,
				status: taskStatus,
				created_at: createdAt,
				message: 'The New Task has been created successfully',
			});

		} catch (error) {
			console.error(error);
			res.status(500).json({ error: 'server fault' });
		}
	});

	app.patch('/tasks/:id', (req, res) => {
		const { id } = req.params;
		const { status } = req.body;

		if (!STATES.includes(status)) {
			return res.status(400).json({ error: 'Bad Status' });
		}

		try {

			const taskID = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

			if (!taskID) {
				return res.status(404).json({ error: 'Unkown Task ID' });
			}

			const update = db.prepare('UPDATE tasks SET status = ? WHERE id = ?');
			update.run(status, id);

			res.status(200).json({
				id: taskID.id,
				title: taskID.title,
				status: status,
				created_at: taskID.created_at,
				message: 'The Task has been updated successfully',
			});

		} catch (error) {
			console.error(error);
			res.status(500).json({ error: 'server fault' });
		}
	});

	return app;
}





