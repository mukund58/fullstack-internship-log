import './App.css'
import ErrorBanner from './components/ErrorBanner'
import TaskCard from './components/TaskCard'
import TaskForm from './components/TaskForm'
import { getTasks, createTask, updateTask } from './api/taskApi'
import { useEffect, useState } from 'react'

function App() {
	const [tasks, setTasks] = useState([])
	const [error, setError] = useState(null)
	const [reversed, setReversed] = useState(false)
	const displayedTasks = reversed ? [...tasks].reverse() : tasks

	useEffect(() => {
		async function fetchTasks() {
			try {
				const data = await getTasks()
				setTasks(data)
			} catch (err) {
				setError(err)
			}
		}

		fetchTasks()
	}, [])

	async function handleCreateTask(title) {

		try {
			setError(null)
			const newTask = await createTask({ title })
			setTasks((prevTasks) => [...prevTasks, newTask])
			return true
		} catch (err) {
			setError(err)
			return false
		}
	}

	async function handleUpdateTaskStatus(id, status) {
		const target = tasks.find( (t) => t.id === id);
		if(!target) return;
		try {
			setError(null)
			const updatedTask = await updateTask(id, { status, version: target.version })
			setTasks((prevTasks) =>
				prevTasks.map((task) => (task.id === id ? updatedTask : task))
			)
		} catch (err) {
			if(err.status === 409 && err.current) {
				setTasks((prevTasks) =>
					prevTasks.map((task) => (task.id === id ? err.current : task))
				)
				setError(new Error(`Task #${id} was updated by another user (now "${err.current.status}"), v${err.current.version}. Please refresh and try again.`));

			} else {
				setError(err)
			}
		}
	}


	return (
		<>
			<div className="App">
				<ErrorBanner error={error} />
				<TaskForm onSubmit={handleCreateTask} />

				<div className="task-list-container">
					<h2>Task List</h2>

					<button type='button' className='reverse-button' onClick={() => setReversed((r) => !r)}> {reversed ? 'Normal Order' : 'Reverse Order'}
					</button>

					<div className="task-list " >
						{displayedTasks.map((task) => (
							<TaskCard
								className="task-card flex-row"
								key={task.id}
								task={task}
								onStatusChange={handleUpdateTaskStatus}
							/>
						))}
					</div>
				</div>
			</div>
		</>
	)
}

export default App
