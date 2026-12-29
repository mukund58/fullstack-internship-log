import { useState } from 'react';

export default function TaskForm({ onSubmit }) {
	const [title, setTitle] = useState('');

	async function handleSubmit(e) {
		e.preventDefault();
		const trimmedTitle = title.trim();


		if (!trimmedTitle) return;
		
		const success = await onSubmit(trimmedTitle);
		if (success) {
			setTitle('');
		}
	}

	return (
		<form onSubmit={handleSubmit}>
			<input
				type="text"
				value={title}
				onChange={(e) => setTitle(e.target.value)}
				placeholder="Enter task title"
			/>
			<button type="submit">Add Task</button>
		</form>
	);
}
