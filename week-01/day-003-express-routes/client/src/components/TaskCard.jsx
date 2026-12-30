const STATUS_OPTIONS = ['To do', 'In progress', 'Done'];

export default function TaskCard({ task, onStatusChange }) {

	return (
		<div className="task-card">
		<h3>{task.id}</h3>
			<h3>{task.title}</h3>
			<select
				value={task.status}
				onChange={(e) => onStatusChange(task.id, e.target.value)}
			>
				{STATUS_OPTIONS.map((status) => (
					<option key={status} value={status}>
						{status}
					</option>
				))}
			</select>
			<small>{task.created_at}</small>
		</div>
	);
}
