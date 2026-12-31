import './App.css'
import ErrorBanner from './components/ErrorBanner'
import TaskCard from './components/TaskCard'
import TaskForm from './components/TaskForm'
import { getTasks, createTask, updateTask } from './api/taskApi'
import { useEffect, useState, useRef } from 'react'

function App() {
	const [tasks, setTasks] = useState([])
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState(null)
	const [loadError, setLoadError] = useState(null)
	const [reversed, setReversed] = useState(false)
	const displayedTasks = reversed ? [...tasks].reverse() : tasks
	const requestIdRef = useRef(0)

	// async function fetchTasks() {
	// 	const reqId = ++requestIdRef.current
	// 	try {
	// 		setIsLoading(true)
	// 		setLoadError(null)
	// 		const data = await getTasks()
	// 		if (reqId !== requestIdRef.current) return // drop stale response
	// 		setTasks(data)
	// 	} catch (err) {
	// 		if (reqId !== requestIdRef.current) return // drop stale error
	// 		setLoadError(err)
	// 	} finally {
	// 		if (reqId === requestIdRef.current) {
	// 			setIsLoading(false)
	// 		}
	// 	}
	// }

	async function fetchTasks(loader = getTasks, label = 'normal') {
		const reqId = ++requestIdRef.current
		console.log(`[START] #${reqId} (${label}) | latest=${requestIdRef.current}`)
		try {
			setIsLoading(true)
			setLoadError(null)
			const data = await loader()
			if (reqId !== requestIdRef.current) {
				console.log(`[DROP]  #${reqId} (${label}) — stale, latest=${requestIdRef.current}`)
				return
			}
			console.log(`[APPLY] #${reqId} (${label}) — ${data.length} tasks`)
			setTasks(data)
		} catch (err) {
			if (reqId !== requestIdRef.current) return
			setLoadError(err)
		} finally {
			if (reqId === requestIdRef.current) {
				setIsLoading(false)
			}
		}
	}

	function handleSimulateRace() {
		// Request #1: real API call, artificially delayed by 1500ms (slow, arrives last)
		fetchTasks(
			() => new Promise((resolve) => setTimeout(() => getTasks().then(resolve), 1500)),
			'slow-old-1500ms'
		)
		// Request #2: real API call, arrives quickly after 200ms (fast, arrives first)
		fetchTasks(
			() => new Promise((resolve) => setTimeout(() => getTasks().then(resolve), 200)),
			'fast-new-200ms'
		)
	}

	useEffect(() => {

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
		const target = tasks.find((t) => t.id === id);
		if (!target) return;
		try {
			setError(null)
			const updatedTask = await updateTask(id, { status, version: target.version })
			setTasks((prevTasks) =>
				prevTasks.map((task) => (task.id === id ? updatedTask : task))
			)
		} catch (err) {
			if (err.status === 409 && err.current) {
				setTasks((prevTasks) =>
					prevTasks.map((task) => (task.id === id ? err.current : task))
				)
				setError(new Error(`Task #${id} was updated by another user (now "${err.current.status}"), v${err.current.version}. Please refresh and try again.`));

			} else {
				setError(err)
			}
		}
	}

	if (isLoading) {
		return (
			<div className="App">
				<h2>Loading...</h2>
			</div>
		)
	}

	return (
		<>

			<div className="App">
				<ErrorBanner error={error} />
				<TaskForm onSubmit={handleCreateTask} />

				<div className="task-list-container">
					<h2>Task List</h2>

					<button type='button' className='reverse-button' onClick={() => setReversed((r) => !r)}>
						{reversed ? 'Normal Order' : 'Reverse Order'}
					</button>

					<button type="button" onClick={handleSimulateRace}>
						Simulate Race
					</button>


					<div className="task-list">
						{loadError ? (
							<div className="error-state">
								<ErrorBanner error={loadError} />
								<button type="button" onClick={() => fetchTasks()}>Retry</button>
							</div>
						) : !displayedTasks.length ? (
							<p>Empty task list</p>
						) : (
							displayedTasks.map((task) => (
								<TaskCard
									className="task-card flex-row"
									key={task.id}
									task={task}
									onStatusChange={handleUpdateTaskStatus}
								/>
							))
						)}
					</div>
				</div>
			</div>
		</>
	)
}

export default App
