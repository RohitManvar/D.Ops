import { House, PenLine, Kanban, Layers, Flag, CalendarDays, FileText, GitPullRequest, Activity, Settings, ShieldCheck, Users, FolderKanban } from 'lucide-react'

export const executorNav = [
  { items: [
    { to: '/', label: 'Home', icon: House },
    { to: '/daily-notes', label: 'Daily notes', icon: PenLine },
    { to: '/kanban', label: 'Board', icon: Kanban },
  ] },
  { label: 'Plan', items: [
    { to: '/backlog', label: 'Backlog', icon: Layers },
    { to: '/sprints', label: 'Sprints', icon: Flag },
    { to: '/whole-sprint', label: 'Product plan', icon: CalendarDays },
    { to: '/documents', label: 'Documents', icon: FileText },
  ] },
  { label: 'Review', items: [
    { to: '/analytics', label: 'Insights', icon: Activity },
    { to: '/github-work', label: 'GitHub', icon: GitPullRequest },
  ] },
]

export const reviewerNav = [
  { items: [
    { to: '/reviewer', label: 'Reviews', icon: ShieldCheck },
    { to: '/team', label: 'Team', icon: Users },
  ] },
]

export const extraPages = [
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const projectTabs = (id) => [
  { to: `/project/${id}`, label: 'Overview', end: true },
  { to: `/project/${id}/backlog`, label: 'Backlog' },
  { to: `/project/${id}/sprints`, label: 'Sprints' },
  { to: `/project/${id}/whole-sprint`, label: 'Plan' },
  { to: `/project-gantt/${id}`, label: 'Timeline' },
  { to: `/project/${id}/documents`, label: 'Documents' },
]
