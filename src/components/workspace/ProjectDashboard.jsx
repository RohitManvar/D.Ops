import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useWorkspace } from '@/context/WorkspaceProvider'
import PageLoader from '@/components/shell/PageLoader'
import { formatShort, parseISODate, todayISO } from '@/lib/date'
import { toBoardColumn } from '@/lib/taskStatus'

const PRIORITY = { High: 0, Medium: 1, Low: 2 }

function Section({ title, to, action, empty, children }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <Link to={to} className="text-sm text-muted-foreground hover:text-foreground">{action}</Link>
      </div>
      {empty ? <p className="border-y border-border py-4 text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  )
}

export default function ProjectDashboard() {
  const { projectId } = useParams()
  const { projects, loadingProjects } = useWorkspace()
  const project = projects.find((p) => p.id === projectId)
  const [data, setData] = useState(null)

  useEffect(() => {
    let live = true
    const load = async () => {
      const mine = (table) => supabase.from(table).select('*').eq('project_id', projectId)
      const [features, sprints, documents] = await Promise.all([
        mine('features'),
        mine('sprints').order('start_date', { ascending: true }),
        mine('documents').order('updated_at', { ascending: false }).limit(5),
      ])
      const ids = (sprints.data || []).map((s) => s.id)
      const tasks = ids.length ? await supabase.from('tasks').select('*').in('sprint_id', ids) : { data: [] }
      if (live) setData({ features: features.data || [], sprints: sprints.data || [], documents: documents.data || [], tasks: tasks.data || [] })
    }
    load()
    return () => { live = false }
  }, [projectId])

  if (loadingProjects || !data) return <PageLoader />

  if (!project) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Project not found</h1>
        <p className="mt-2 text-muted-foreground">It may have been deleted, or it belongs to another account.</p>
        <Link to="/projects" className="mt-4 inline-block font-medium text-blue-600 hover:underline dark:text-blue-300">See your projects</Link>
      </div>
    )
  }

  const today = todayISO()
  const { features, sprints, documents, tasks } = data
  const base = `/project/${projectId}`
  const phases = [...new Set(tasks.map((t) => t.phase || 'General'))].map((name) => {
    const list = tasks.filter((t) => (t.phase || 'General') === name)
    return { name, total: list.length, done: list.filter((t) => toBoardColumn(t.status) === 'Done').length }
  })
  const done = tasks.filter((t) => toBoardColumn(t.status) === 'Done').length
  const when = (s) => {
    if (s.end_date && s.end_date < today) return 'Finished'
    if (s.start_date && s.start_date > today) return 'Next'
    return s.start_date ? 'Now' : 'No dates'
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{project.name}</h1>
        <p className="mt-1 text-muted-foreground">
          {[project.company, project.start_date && `started ${parseISODate(project.start_date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`].filter(Boolean).join(', ')}
        </p>
      </header>

      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        <Section title={tasks.length ? `Plan: ${done} of ${tasks.length} tasks done` : 'Plan'} to={`${base}/whole-sprint`} action="Open plan" empty={!phases.length && 'No tasks yet. Add the first ones in the plan.'}>
          <ul className="space-y-4 border-t border-border pt-4">
            {phases.map((p) => (
              <li key={p.name}>
                <div className="mb-1.5 flex justify-between gap-4 text-sm"><span className="font-medium">{p.name}</span><span className="tabular-nums text-muted-foreground">{p.done}/{p.total}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${(p.done / p.total) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Sprints" to={`${base}/sprints`} action="All sprints" empty={!sprints.length && 'No sprints planned yet.'}>
          <ul className="divide-y divide-border border-y border-border">
            {sprints.slice(-4).map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium leading-snug">{s.goal}</p>
                  {s.start_date && <p className="mt-0.5 text-sm text-muted-foreground">{formatShort(s.start_date)}{s.end_date && ` to ${formatShort(s.end_date)}`}</p>}
                </div>
                <span className={`shrink-0 text-sm ${when(s) === 'Now' ? 'font-medium text-blue-600 dark:text-blue-300' : 'text-muted-foreground'}`}>{when(s)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Top of the backlog" to={`${base}/backlog`} action={`All ${features.length || ''}`.trim()} empty={!features.length && 'The backlog is empty.'}>
          <ul className="divide-y divide-border border-y border-border">
            {[...features].sort((a, b) => (PRIORITY[a.priority] ?? 3) - (PRIORITY[b.priority] ?? 3)).slice(0, 4).map((f) => (
              <li key={f.id} className="flex items-baseline justify-between gap-4 py-3">
                <span className="font-medium">{f.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{[f.priority, f.estimation].filter(Boolean).join(', ')}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Documents" to={`${base}/documents`} action="All documents" empty={!documents.length && 'No documents yet.'}>
          <ul className="divide-y divide-border border-y border-border">
            {documents.map((d) => (
              <li key={d.id}>
                <Link to={`${base}/documents/${d.id}`} className="flex items-center gap-3 py-3 hover:text-blue-600 dark:hover:text-blue-300">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">{d.title || 'Untitled document'}</span>
                  <span className="ml-auto shrink-0 text-sm text-muted-foreground">{formatShort(d.updated_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}
