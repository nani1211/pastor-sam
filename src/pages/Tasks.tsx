import { useMemo, useState, type FormEvent } from 'react';
import type { StoreApi } from '../hooks/useStore';
import { dueLabel } from '../lib/dates';
import type { Priority, Task } from '../types';

type Props = { store: StoreApi };

export function TasksPage({ store }: Props) {
  const { state, toggleTask, addTask } = store;
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');

  const open = useMemo(
    () =>
      state.tasks
        .filter((t) => !t.done)
        .sort((a, b) => {
          const rank = { high: 0, medium: 1, low: 2 } as const;
          return rank[a.priority] - rank[b.priority] || a.dueDate.localeCompare(b.dueDate);
        }),
    [state.tasks],
  );
  const done = state.tasks.filter((t) => t.done);

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const task: Omit<Task, 'id' | 'done'> = {
      title: title.trim(),
      priority,
      dueDate: '2026-12-05',
      area: 'ministry',
    };
    addTask(task);
    setTitle('');
    setPriority('medium');
  }

  return (
    <div className="page">
      <p className="eyebrow">Tasks</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        Ministry to-dos
      </h1>
      <p className="meta" style={{ marginBottom: 14 }}>
        Personal priorities with due dates — keep the list short.
      </p>

      <div className="status-strip">
        <span className="status-pill tabular">{open.length} awaiting follow-up</span>
        <span className="status-pill calm tabular">{done.length} done</span>
      </div>

      <form onSubmit={onAdd} className="panel" style={{ marginBottom: 18 }}>
        <div className="field">
          <label htmlFor="task-title">New task</label>
          <input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs attention?"
          />
        </div>
        <div className="field">
          <label htmlFor="task-priority">Priority</label>
          <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <button className="cta" type="submit">
          Add task
        </button>
      </form>

      <div className="section-head">
        <h2>Open</h2>
        <span className="tabular">{open.length}</span>
      </div>
      <div className="row-list list-enter">
        {open.map((task) => (
          <button key={task.id} className="task-row" onClick={() => toggleTask(task.id)}>
            <span className="check" />
            <span>
              <p className="row-title">{task.title}</p>
              <p className="row-sub">
                {dueLabel(task.dueDate)} · {task.area}
              </p>
            </span>
            <span className={`badge ${task.priority}`}>{task.priority}</span>
          </button>
        ))}
        {open.length === 0 && <p className="empty">All clear — nice work.</p>}
      </div>

      {done.length > 0 && (
        <section className="section" style={{ marginTop: 24 }}>
          <div className="section-head">
            <h2>Done</h2>
            <span className="tabular">{done.length}</span>
          </div>
          <div className="row-list">
            {done.map((task) => (
              <button key={task.id} className="task-row done" onClick={() => toggleTask(task.id)}>
                <span className="check">✓</span>
                <span>
                  <p className="row-title">{task.title}</p>
                  <p className="row-sub">{task.area}</p>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
