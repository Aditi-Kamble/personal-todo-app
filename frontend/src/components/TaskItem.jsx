const fmt = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
  return (
    <li className={`task p-${task.priority} ${task.completed ? 'done' : ''} ${overdue ? 'late' : ''}`}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task)}
        aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
      />
      <div className="task-body">
        <strong>{task.title}</strong>
        {task.description && <p>{task.description}</p>}
        <span className="meta">
          <span className="badge">{task.priority} priority</span>
          {task.dueDate && <span className={overdue ? 'due late-text' : 'due'}>{overdue ? 'Overdue, was due ' : 'Due '}{fmt(task.dueDate)}</span>}
        </span>
      </div>
      <div className="task-actions">
        <button className="ghost" onClick={() => onEdit(task)}>Edit</button>
        <button className="ghost danger" onClick={() => onDelete(task)}>Delete</button>
      </div>
    </li>
  );
}
