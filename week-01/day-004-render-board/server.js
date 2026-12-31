import express from 'express';
import { STATES } from './contract.js';
import { openStore, seed } from "./store.js";


export function createApp(dbFile = 'task.db') {

	const app = express();
	
	const { db,all,move } = openStore(dbFile);

	app.use(express.json());

	app.get('/', (req, res) => {
		console.log('Health check endpoint hit');
		res.send("Server is healthy");
	});


	app.get('/tasks/:id', (req, res) => {
		const id = Number(req.params.id);
		if(!Number.isInteger(id) || id <= 0) {
			return res.status(400).json({ error: 'Invalid Task ID' });
		}
		try {
			const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
			if (!task) {
				return res.status(404).json({ error: 'Unknown Task ID' });
			}
			res.status(200).json(task);
		} catch (error) {
			res.status(500).json({ error: 'server fault' });
		}
	});
	app.get('/tasks', (req, res) => {

		try {
			const tasks = all.all();
			res.json(tasks);
		} catch (error) {
			res.status(500).json({ error: 'server fault' });
		}
	});

	app.post('/tasks', (req, res) => {
		const { title, status } = req.body ?? {};

		const cleanTitle = typeof title === 'string' ? title.trim() : '';

		if (!STATES.includes(status) && status !== undefined) {
			return res.status(400).json({ error: 'Bad Status' });
		}
		if (!cleanTitle || cleanTitle.length === 0 ) {
			return res.status(400).json({ error: 'blank title' })
		}
		try {			
			const createdAt = new Date().toISOString();
			const insert = db.prepare('INSERT INTO tasks (title, status,created_at) VALUES (?, ?,?)');

			const taskStatus = status || 'To do';

			const info = insert.run(cleanTitle, taskStatus, createdAt);

			res.status(201).json({
				id: Number(info.lastInsertRowid),
				title: cleanTitle,
				status: taskStatus,
				created_at: createdAt,
				version: 1,
				message: 'The New Task has been created successfully',
			});

		} catch (error) {
			if (error.errcode === 1555) {
				return res.status(409).json({ error: 'Duplicate Task ID' });
			} else if (error.errcode === 5) {
				return res.status(503).json({ error: 'Retry and reload the page' });
			}
			console.error(error);
			res.status(500).json({ error: 'server fault' });
		}
	});

	app.patch('/tasks/:id', (req, res) => {
		const id = Number(req.params.id);
		if(!Number.isInteger(id) || id <= 0) {
			return res.status(400).json({ error: 'Invalid Task ID' });
		}
		const { status,version } = req.body ?? {};

		

		if (!STATES.includes(status)) {
			return res.status(400).json({ error: 'Bad Status' });
		}

		try {

			const taskID = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

			if (!taskID) {
				return res.status(404).json({ error: 'Unknown Task ID' });
			}

			const info = move.run(status, id,Number(version));
			if(info.changes === 0) {
				const current = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
				return res.status(409).json({ error: 'version Conflict',current:current });
			}


			res.status(200).json({
				id: taskID.id,
				title: taskID.title,
				status: status,
				created_at: taskID.created_at,
				version: taskID.version + 1,
				message: 'The Task has been updated successfully',
			});

		} catch (error) {
			if (error.errcode === 5) {
				return res.status(503).json({ error: 'Retry and reload the page' });
			}
			console.error(error);
			res.status(500).json({ error: 'server fault' });
		}
	});

	return app;
}





