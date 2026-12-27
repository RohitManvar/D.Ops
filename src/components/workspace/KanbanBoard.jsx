import React, { useEffect, useState } from 'react'
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCorners, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useAuth } from '@/context/AuthProvider'
import { useWorkspace } from '@/context/WorkspaceProvider'
import { useToast } from '@/components/ui/toast'
import PageLoader from '@/components/shell/PageLoader'
import { BOARD_COLUMNS, toBoardColumn } from '@/lib/taskStatus'
import { formatShort, todayISO } from '@/lib/date'

const EXECUTION_STAGES = ['Requirement', 'Design', 'Development', 'Testing', 'Bug Fixing', 'Deployment', 'Documentation']

const DOT = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-blue-500',
  Testing: 'bg-amber-500',
  Done: 'bg-emerald-600',
}

function CardFace({ task, project, lifted, children }) {
  const late = task.end_date && task.end_date < todayISO() && toBoardColumn(task.status) !== 'Done'
  return (
    <div className={`rounded-xl border bg-card p-3.5 ${lifted ? 'rotate-1 border-blue-400 shadow-xl' : 'border-border'}`}>
      <p className="text-sm font-medium leading-snug">{task.title}</p>
      {(project || task.end_date) && (
        <p className="mt-1.5 flex justify-between gap-3 text-xs text-muted-foreground">
          <span className="truncate">{project}</span>
          {task.end_date && <span className={`shrink-0 ${late ? 'font-medium text-red-600 dark:text-red-400' : ''}`}>{formatShort(task.end_date)}</span>}
        </p>
      )}
      {children}
    </div>
  )
}

function TaskCard({ task, project, onMove, onStage }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id })
  // Selects sit inside the draggable card, so keep their pointer and key events to themselves
  const stop = { onPointerDown: (e) => e.stopPropagation(), onTouchStart: (e) => e.stopPropagation(), onKeyDown: (e) => e.stopPropagation() }
  const select = 'h-7 min-w-0 cursor-pointer rounded-md bg-slate-100 px-1.5 text-xs text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200'
  return (
    <li ref={setNodeRef} {...listeners} {...attributes} role="listitem" aria-label={task.title} className={`cursor-grab touch-manipulation rounded-xl active:cursor-grabbing ${isDragging ? 'opacity-30' : ''}`}>
      <CardFace task={task} project={project}>
        <div className="mt-3 flex gap-1.5" {...stop}>
          <select aria-label={`Stage of ${task.title}`} value={task.execution_stage || ''} onChange={(e) => onStage(task.id, e.target.value)} className={select}>
            {!task.execution_stage && <option value="">Stage</option>}
            {EXECUTION_STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select aria-label={`Column of ${task.title}`} value={toBoardColumn(task.status)} onChange={(e) => onMove(task.id, e.target.value)} className={`${select} md:sr-only md:focus:not-sr-only`}>
            {BOARD_COLUMNS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </CardFace>
    </li>
  )
}

function AddTask({ column, onAdd }) {
  const [title, setTitle] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (title.trim() && await onAdd(title.trim(), column)) setTitle('')
  }
  return (
    <form onSubmit={submit} className="mt-2 flex h-10 items-center gap-2 rounded-xl px-3 text-muted-foreground focus-within:bg-card focus-within:ring-1 focus-within:ring-blue-500 hover:bg-card">
      <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
      <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label={`Add a task to ${column}`} placeholder="Add a task" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
    </form>
  )
}

function Column({ name, tasks, projectName, onAdd, ...actions }) {
  const { setNodeRef, isOver } = useDroppable({ id: name })
  return (
    <section ref={setNodeRef} aria-label={name} className={`flex w-[280px] shrink-0 snap-start flex-col rounded-2xl p-2.5 transition-colors lg:w-auto lg:min-w-[220px] lg:flex-1 ${isOver ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-slate-100 dark:bg-slate-900'}`}>
      <h2 className="flex items-center gap-2 px-1.5 pb-3 pt-1.5 font-sans text-sm font-semibold">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DOT[name]}`} /> {name}
        <span className="font-normal tabular-nums text-muted-foreground">{tasks.length}</span>
      </h2>
      <ul className="space-y-2">
        {tasks.map((t) => <TaskCard key={t.id} task={t} project={projectName(t)} {...actions} />)}
      </ul>
      <AddTask column={name} onAdd={onAdd} />
    </section>
  )
}

export default function KanbanBoard() {
  const { user } = useAuth()
  const { projects } = useWorkspace()
  const { addToast } = useToast()
  const [tasks, setTasks] = useState([])
  const [sprints, setSprints] = useState([])
  const [loading, setLoading] = useState(true)
  const [dragId, setDragId] = useState(null)
  const userId = user.id

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )

  useEffect(() => {
    let live = true
    Promise.all([
      supabase.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('sprints').select('id, project_id').eq('user_id', userId),
    ]).then(([t, s]) => {
      if (!live) return
      if (t.error) addToast('Couldn’t load your tasks. Check your connection and reload.', 'error', 6000)
      setTasks(t.data || [])
      setSprints(s.data || [])
      setLoading(false)
    })
    return () => { live = false }
  }, [userId, addToast])

  const projectName = (task) => {
    const projectId = sprints.find((s) => s.id === task.sprint_id)?.project_id
    return projects.find((p) => p.id === projectId)?.name
  }

  const patch = async (id, changes) => {
    const before = tasks.find((t) => t.id === id)
    const apply = (values) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...values } : t)))
    apply(changes)
    const { error } = await supabase.from('tasks').update(changes).eq('id', id)
    if (error) {
      apply(Object.fromEntries(Object.keys(changes).map((k) => [k, before[k]])))
      addToast(`“${before.title}” didn’t save, so it was put back.`, 'error', 5000)
    }
  }

  const move = (id, column) => {
    const task = tasks.find((t) => t.id === id)
    if (task && toBoardColumn(task.status) !== column) patch(id, { status: column })
  }

  const add = async (title, column) => {
    const { data, error } = await supabase.from('tasks').insert({ title, status: column, execution_stage: 'Requirement', user_id: userId }).select().single()
    if (error) { addToast(error.message, 'error'); return false }
    setTasks((all) => [...all, data])
    return true
  }

  if (loading) return <PageLoader />

  const dragged = tasks.find((t) => t.id === dragId)

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Board</h1>
      <DndContext
        sensors={sensors}
        collisionDetection={(args) => { const hit = pointerWithin(args); return hit.length ? hit : closestCorners(args) }}
        onDragStart={({ active }) => setDragId(active.id)}
        onDragCancel={() => setDragId(null)}
        onDragEnd={({ active, over }) => { setDragId(null); if (over) move(active.id, over.id) }}
      >
        <div className="-mx-4 flex snap-x scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-6 md:mx-0 md:px-0">
          {BOARD_COLUMNS.map((name) => (
            <Column key={name} name={name} tasks={tasks.filter((t) => toBoardColumn(t.status) === name)} projectName={projectName} onAdd={add} onMove={move} onStage={(id, stage) => patch(id, { execution_stage: stage })} />
          ))}
        </div>
        <DragOverlay>{dragged && <CardFace task={dragged} project={projectName(dragged)} lifted />}</DragOverlay>
      </DndContext>
    </div>
  )
}
