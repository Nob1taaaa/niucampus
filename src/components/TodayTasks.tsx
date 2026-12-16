import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";

type Task = { name: string; done: boolean };

export default function TodayTasks({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const date = new Date().toLocaleDateString("en-CA");
  const key = "niu:tasks:" + userId;
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const entry = JSON.parse(localStorage.getItem(key) || "null");
      if (entry?.date === date && Array.isArray(entry.tasks)) return entry.tasks;
    } catch { /* Storage may be disabled. */ }
    return [];
  });
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const completed = tasks.filter(t => t.done).length;
  function update(next: Task[]) {
    setTasks(next);
    try {
      localStorage.setItem(key, JSON.stringify({ date, tasks: next }));
      setError(false);
    } catch { setError(true); }
  }
  if (compact) return <Link to="/planner" className="mb-4 flex justify-between rounded-2xl bg-muted p-4 font-bold">
    Today’s tasks <span>{tasks.length ? completed + " of " + tasks.length + " done" : "Add a task →"}</span>
  </Link>;
  return <section className="mb-6 rounded-3xl border p-5">
    <div className="flex items-center justify-between">
      <h2 className="text-xl">Today’s tasks</h2>
      <strong aria-live="polite">{completed}/{tasks.length}</strong>
    </div>
    <p className="my-2 text-xs text-muted-foreground">On this device · Resets each day</p>
    <progress className="w-full accent-primary" aria-label="Tasks completed" value={completed} max={tasks.length || 1}/>
    {tasks.map((task, i) => <div key={i} className="flex items-center border-b">
      <label className="flex min-w-0 flex-1 items-center gap-3 py-3">
        <input className="size-5 shrink-0 accent-primary" type="checkbox" checked={task.done}
          onChange={() => update(tasks.map((t, j) => i===j ? {...t,done:!t.done} : t))}/>
        <span className={"break-all " + (task.done ? "line-through text-muted-foreground" : "")}>{task.name}</span>
      </label>
      <button className="p-3" aria-label={"Delete " + task.name} onClick={()=>update(tasks.filter((_, j)=>j!==i))}><Trash2 className="size-4"/></button>
    </div>)}
    <form className="mt-3 flex gap-2" onSubmit={e=>{
      e.preventDefault();
      if (!draft.trim()) return;
      update([...tasks,{name:draft.trim(),done:false}]);
      setDraft("");
    }}>
      <input className="min-w-0 flex-1 rounded-xl bg-muted px-3" maxLength={100} aria-label="New task" placeholder="Revise stacks" value={draft} onChange={e=>setDraft(e.target.value)}/>
      <button disabled={!draft.trim()} className="rounded-xl bg-primary px-5 font-bold text-white disabled:opacity-50">Add</button>
    </form>
    {error && <p role="alert">Storage unavailable. Your changes will be lost when you leave.</p>}
  </section>;
}
