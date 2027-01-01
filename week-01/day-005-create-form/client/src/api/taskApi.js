const BASE_URL = '';

export async function getTasks() {
	const response = await fetch(`${BASE_URL}/tasks`);
	if (!response.ok) {
		throw new Error(`Failed to fetch tasks (${response.status})`);
	}
	return response.json();
}

export async function createTask(task) {
	const response = await fetch(`${BASE_URL}/tasks`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(task),
	});
	if (!response.ok) {
		throw new Error(`Failed to create task (${response.status})`);
	}
	return response.json();
}

export async function updateTask(id, status) {
	const res = await fetch(`${BASE_URL}/tasks/${id}`, {
		method: 'PATCH',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(status),
	});
	const data = await res.json();
	if (!res.ok) {
		const err = new Error(data.error ||  `Failed to update task (${res.status})`);
		err.status = res.status;
		err.current = data.current;
		throw err;
	}
	return data;
   
}

