import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, FileText, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useAuth } from '@/context/AuthProvider'
import { useWorkspace } from '@/context/WorkspaceProvider'
import { useToast } from '@/components/ui/toast'
import { buildWhatsappMessage, createEmptyNote } from '@/hooks/useNotesManager'
import { addDays, daysBetween, formatShort, parseISODate, todayISO } from '@/lib/date'
import { toBoardColumn } from '@/lib/taskStatus'
import PageLoader from '@/components/shell/PageLoader'
import { displayName } from '@/components/shell/Avatar'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const written = (note) => (note?.updates || []).filter((u) => u.text?.trim())

function SectionHead({ title, to, action }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {to && <Link to={to} className="text-sm text-muted-foreground hover:text-foreground">{action}</Link>}
    </div>
  )
}

function Today({ note, onToggle, onAdd }) {
  const [text, setText] = useState('')
  const items = written(note)
  const done = items.filter((u) => u.done).length

  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }

  return (
    <section aria-label="Today" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-4 px-5 pt-5 md:px-6">
        <h2 className="text-lg font-semibold tracking-tight">Today</h2>
        {items.length > 0 && <span className="text-sm tabular-nums text-muted-foreground">{done} of {items.length} done</span>}
      </div>
      <ul className="px-3 py-3 md:px-4">
        {items.map((u) => (
          <li key={u.id}>
            <label className="group flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-accent">
              <input type="checkbox" checked={u.done} onChange={() => onToggle(u.id)} className="peer sr-only" />
              <span aria-hidden="true" className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 ${u.done ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 group-hover:border-emerald-600'}`}>
                {u.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
              <span className={`text-[15px] leading-snug ${u.done ? 'text-muted-foreground line-through decoration-slate-400' : ''}`}>{u.text}</span>
            </label>
          </li>
        ))}
        {items.length === 0 && <li className="px-2 py-2 text-[15px] text-muted-foreground">Nothing written down yet. What are you working on?</li>}
      </ul>
      <form onSubmit={submit} className="flex items-center gap-3 border-t border-border px-5 md:px-6">
        <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Add a task for today" placeholder="Add a task for today" className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
        {text.trim() && <button type="submit" className="text-sm font-medium text-blue-600 dark:text-blue-300">Add</button>}
      </form>
      <Link to="/daily-notes" className="flex items-center justify-between gap-4 border-t border-border px-5 py-3.5 text-sm font-medium hover:bg-accent md:px-6">
        Write up the day and send it <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  )
}

function Fortnight({ notes }) {
  const today = todayISO()
  const days = useMemo(() => {
    const byDate = new Map()
    notes.forEach((n) => {
      const done = written(n).filter((u) => u.done).length
      byDate.set(n.date, (byDate.get(n.date) || 0) + done)
    })
    return Array.from({ length: 14 }, (_, i) => {
      const date = addDays(today, i - 13)
      return { date, done: byDate.get(date) || 0 }
    })
  }, [notes, today])
  const max = Math.max(1, ...days.map((d) => d.done))
  const total = days.reduce((sum, d) => sum + d.done, 0)

  return (
    <section>
      <SectionHead title="Last two weeks" to="/analytics" action="Insights" />
      <p className="mb-4 text-sm text-muted-foreground">{total} {total === 1 ? 'task' : 'tasks'} finished</p>
      <ol className="flex h-24 items-end gap-1.5">
        {days.map((d) => (
          <li key={d.date} title={`${formatShort(d.date)}: ${d.done} done`} className="flex h-full flex-1 flex-col justify-end gap-1.5">
            <span className="sr-only">{formatShort(d.date)}: {d.done} done</span>
            <span aria-hidden="true" style={{ height: d.done ? `${(d.done / max) * 100}%` : '3px' }} className={`w-full rounded ${d.date === today ? 'bg-blue-600 dark:bg-blue-400' : d.done ? 'bg-blue-200 dark:bg-blue-800' : 'bg-slate-200 dark:bg-slate-700'}`} />
            <span aria-hidden="true" className={`text-center text-[11px] ${d.date === today ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
              {parseISODate(d.date).toLocaleDateString(undefined, { weekday: 'narrow' })}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function CurrentSprint({ sprint, tasks, project }) {
  if (!sprint) {
    return (
      <section>
        <SectionHead title="Current sprint" />
        <p className="text-sm text-muted-foreground">No sprint covers today. <Link to="/sprints" className="font-medium text-blue-600 hover:underline dark:text-blue-300">Plan one</Link></p>
      </section>
    )
  }
  const mine = tasks.filter((t) => t.sprint_id === sprint.id)
  const done = mine.filter((t) => toBoardColumn(t.status) === 'Done').length
  const left = sprint.end_date ? daysBetween(todayISO(), sprint.end_date) : null
  const time = left == null ? 'No end date' : left === 0 ? 'Ends today' : left < 0 ? 'Past its end date' : `${left} ${left === 1 ? 'day' : 'days'} left`

  return (
    <section>
      <SectionHead title="Current sprint" to={sprint.project_id ? `/project/${sprint.project_id}/sprints` : '/sprints'} action="Open" />
      <p className="font-medium leading-snug">{sprint.goal}</p>
      <p className="mt-1 text-sm text-muted-foreground">{[project?.name, time].filter(Boolean).join(', ')}</p>
      {mine.length > 0 && (
        <>
          <div className="mt-4 flex gap-1" aria-hidden="true">
            {['Done', 'Testing', 'In Progress', 'To Do'].flatMap((col) => mine.filter((t) => toBoardColumn(t.status) === col)).map((t) => {
              const col = toBoardColumn(t.status)
              return <span key={t.id} title={`${t.title}: ${col}`} className={`h-2 flex-1 rounded-full ${col === 'Done' ? 'bg-emerald-600' : col === 'To Do' ? 'bg-slate-200 dark:bg-slate-700' : 'bg-blue-500'}`} />
            })}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{done} of {mine.length} tasks done</p>
        </>
      )}
    </section>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const { projects } = useWorkspace()
  const { addToast } = useToast()
  const [data, setData] = useState(null)
  const today = todayISO()
  const userId = user.id

  useEffect(() => {
    let live = true
    const mine = (table) => supabase.from(table).select('*').eq('user_id', userId)
    Promise.all([
      mine('notes').gte('date', addDays(today, -13)).order('date', { ascending: false }),
      mine('tasks'),
      mine('sprints').order('start_date', { ascending: false }),
      mine('documents').order('updated_at', { ascending: false }).limit(4),
    ]).then(([notes, tasks, sprints, docs]) => {
      if (!live) return
      if (notes.error) addToast('Couldn’t load your notes. Check your connection and reload.', 'error', 6000)
      setData({ notes: notes.data || [], tasks: tasks.data || [], sprints: sprints.data || [], docs: docs.data || [] })
    })
    return () => { live = false }
  }, [userId, today, addToast])

  if (!data) return <PageLoader />

  const todayNote = data.notes.find((n) => n.date === today)
  const doing = data.tasks.filter((t) => ['In Progress', 'Testing'].includes(toBoardColumn(t.status)))
  const sprint = data.sprints.find((s) => s.start_date && s.start_date <= today && (!s.end_date || s.end_date >= today))
    || data.sprints.find((s) => s.status === 'Active')
  const projectOf = (id) => projects.find((p) => p.id === id)
  const sprintProject = (sprintId) => projectOf(data.sprints.find((s) => s.id === sprintId)?.project_id)

  const setNote = (note) => setData((d) => ({ ...d, notes: [note, ...d.notes.filter((n) => n.id !== note.id)] }))

  const saveUpdates = async (updates) => {
    const next = { ...todayNote, updates }
    next.whatsapp_message = buildWhatsappMessage(next)
    setNote(next)
    const { error } = await supabase.from('notes').update({ updates, whatsapp_message: next.whatsapp_message }).eq('id', next.id).eq('user_id', userId)
    if (error) {
      setNote(todayNote)
      addToast('That change didn’t save. Try again.', 'error')
    }
  }

  const addTask = async (text) => {
    const update = { id: crypto.randomUUID(), text, done: false }
    if (todayNote) return saveUpdates([...written(todayNote), update])
    const { id: _id, pinned: _p, tags: _t, ...note } = createEmptyNote(userId, user.user_metadata?.customProjects?.[0] || projects[0]?.name)
    note.updates = [update]
    note.whatsapp_message = buildWhatsappMessage(note)
    const { data: created, error } = await supabase.from('notes').insert(note).select().single()
    if (error) return addToast('That task didn’t save. Try again.', 'error')
    setNote(created)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{greeting()}, {displayName(user).split(' ')[0]}</h1>
        <p className="mt-1 text-muted-foreground">{parseISODate(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </header>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-10">
          <Today note={todayNote} onAdd={addTask} onToggle={(id) => saveUpdates(todayNote.updates.map((u) => (u.id === id ? { ...u, done: !u.done } : u)))} />

          <section>
            <SectionHead title="In progress" to="/kanban" action="Open board" />
            {doing.length === 0 ? <p className="text-sm text-muted-foreground">Nothing in progress on the board.</p> : (
              <ul className="divide-y divide-border border-y border-border">
                {doing.map((t) => (
                  <li key={t.id} className="flex items-center gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{t.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{[sprintProject(t.sprint_id)?.name, t.phase].filter(Boolean).join(', ') || 'No project'}</p>
                    </div>
                    {t.end_date && (
                      <span className={`shrink-0 text-sm ${t.end_date < today ? 'font-medium text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
                        {t.end_date < today ? 'Was due' : 'Due'} {formatShort(t.end_date)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-10">
          <CurrentSprint sprint={sprint} tasks={data.tasks} project={projectOf(sprint?.project_id)} />
          <Fortnight notes={data.notes} />
          <section>
            <SectionHead title="Recent documents" to="/documents" action="All" />
            {data.docs.length === 0 ? <p className="text-sm text-muted-foreground">No documents yet.</p> : (
              <ul className="-mx-2">
                {data.docs.map((d) => (
                  <li key={d.id}>
                    <Link to={d.project_id ? `/project/${d.project_id}/documents/${d.id}` : `/documents/${d.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-accent">
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{d.title || 'Untitled document'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
