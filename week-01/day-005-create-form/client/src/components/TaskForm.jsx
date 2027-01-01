import { useRef, useState } from 'react'

export default function TaskForm({ onCreateTask }) {
	const [title, setTitle] = useState('')
	const [validationError, setValidationError] = useState(null)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const submittingRef = useRef(false)

	async function handleSubmit(e) {
		e.preventDefault()

		// Synchronous lock prevents double-Enter/double-click before re-render
		if (submittingRef.current) return

		const trimmed = title.trim()
		if (!trimmed) {
			setValidationError('Task title cannot be empty or spaces only.')
			return
		}

		setValidationError(null)
		submittingRef.current = true
		setIsSubmitting(true)

		try {
			await onCreateTask(trimmed)
			setTitle('') // Clear only after saved API response succeeds
		} catch {
			// Keep draft in input so the user can retry without retyping
		} finally {
			submittingRef.current = false
			setIsSubmitting(false)
		}
	}

	return (
		<form onSubmit={handleSubmit} aria-busy={isSubmitting}>
			<label htmlFor="task-title">Task title</label>
			<div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
				<input
					id="task-title"
					type="text"
					value={title}
					onChange={(e) => {
						setTitle(e.target.value)
						if (validationError) setValidationError(null)
					}}
					placeholder="Draft landing page"
					aria-invalid={Boolean(validationError)}
					aria-describedby={validationError ? 'task-title-error' : undefined}
				/>
				<button type="submit" disabled={isSubmitting}>
					{isSubmitting ? 'Saving...' : 'Add Task'}
				</button>
			</div>
			{validationError && (
				<p id="task-title-error" role="alert" style={{ color: '#b91c1c', marginTop: '4px' }}>
					{validationError}
				</p>
			)}
		</form>
	)
}
