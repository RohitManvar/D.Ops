import React, { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, matchPath, useLocation } from 'react-router-dom'
import { Menu, Moon, Plus, Search, Settings, Share2, Sun, X } from 'lucide-react'
import { useAuth } from '@/context/AuthProvider'
import { useTheme } from '@/context/ThemeProvider'
import { useWorkspace } from '@/context/WorkspaceProvider'
import { supabase } from '@/lib/supabaseClient'
import { exitDemo, isDemo } from '@/lib/demo/mode'
import { cn } from '@/lib/utils'
import ProfilePanel from '@/components/ProfilePanel'
import SharePanel from '@/components/SharePanel'
import NewProjectDialog from './NewProjectDialog'
import Avatar, { displayName } from './Avatar'
import PageLoader from './PageLoader'
import { executorNav, projectTabs, reviewerNav } from './nav'

const openPalette = () => window.dispatchEvent(new Event('open-command-palette'))

const itemClass = ({ isActive }) => cn(
  'flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors',
  isActive
    ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-200'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
)

function Sidebar({ onNewProject, onProfile }) {
  const { user, isReviewer } = useAuth()
  const { projects } = useWorkspace()
  const { pathname } = useLocation()
  const groups = isReviewer ? reviewerNav : executorNav
  const inProject = matchPath('/project/:projectId/*', pathname) || matchPath('/project-gantt/:projectId', pathname)
  const currentProject = inProject?.params.projectId

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center px-5">
        <Link to="/" className="flex items-center gap-2.5 font-heading text-lg font-semibold tracking-tight">
          <img src="/icon-192.png" alt="" className="h-7 w-7" /> D.Ops
        </Link>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
        {groups.map((group, i) => (
          <div key={i} className="mb-5">
            {group.label && <p className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{group.label}</p>}
            {group.items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={itemClass}>
                <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} /> {item.label}
              </NavLink>
            ))}
          </div>
        ))}

        {!isReviewer && (
          <div>
            <div className="mb-1 flex items-center justify-between pl-2.5 pr-1">
              <Link to="/projects" className="text-xs font-medium text-muted-foreground hover:text-foreground">Projects</Link>
              <button type="button" onClick={onNewProject} aria-label="New project" title="New project" className="rounded-md p-1.5 text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {projects.slice(0, 8).map((p) => (
              <Link key={p.id} to={`/project/${p.id}`} aria-current={currentProject === p.id ? 'page' : undefined} className={itemClass({ isActive: currentProject === p.id })}>
                <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-200 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {p.name[0]?.toUpperCase()}
                </span>
                <span className="truncate">{p.name}</span>
              </Link>
            ))}
            {projects.length > 8 && <Link to="/projects" className={itemClass({ isActive: false })}>All {projects.length} projects</Link>}
            {projects.length === 0 && (
              <button type="button" onClick={onNewProject} className="px-2.5 py-1.5 text-left text-sm text-blue-600 hover:underline dark:text-blue-300">Create your first project</button>
            )}
          </div>
        )}
      </nav>

      <div className="flex shrink-0 items-center gap-1 border-t border-border p-3">
        <button type="button" onClick={onProfile} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800">
          <Avatar user={user} />
          <span className="truncate text-sm font-medium">{displayName(user)}</span>
        </button>
        <NavLink to="/settings" aria-label="Settings" title="Settings" className={({ isActive }) => cn('rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800', isActive ? 'text-blue-600 dark:text-blue-300' : 'text-muted-foreground')}>
          <Settings className="h-4 w-4" />
        </NavLink>
      </div>
    </div>
  )
}

function Topbar({ onMenu, onShare }) {
  const { isReviewer } = useAuth()
  const { dark, toggleTheme } = useTheme()
  const { projects } = useWorkspace()
  const { pathname } = useLocation()

  const match = matchPath('/project/:projectId/*', pathname) || matchPath('/project-gantt/:projectId', pathname)
  const project = match && projects.find((p) => p.id === match.params.projectId)

  const searchButton = (
    <button type="button" onClick={openPalette} aria-label="Search" className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground xl:w-56 xl:border xl:border-border xl:bg-card">
      <Search className="h-4 w-4" />
      <span className="hidden xl:inline">Search</span>
      <kbd className="ml-auto hidden font-sans text-xs xl:inline">Ctrl K</kbd>
    </button>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur print:hidden">
      <div className="flex h-14 items-center gap-2 px-3 md:px-6">
        <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-muted-foreground hover:bg-accent lg:hidden">
          <Menu className="h-5 w-5" />
        </button>

        {project ? (
          <>
            <span className="truncate text-sm font-semibold">{project.name}</span>
            <nav aria-label={project.name} className="hidden h-full min-w-0 items-stretch gap-1 overflow-x-auto pl-4 md:flex">
              <ProjectTabs id={project.id} />
            </nav>
          </>
        ) : searchButton}

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {project && searchButton}
          <button type="button" onClick={toggleTheme} aria-label={dark ? 'Use light theme' : 'Use dark theme'} title={dark ? 'Use light theme' : 'Use dark theme'} className="rounded-lg p-2.5 text-muted-foreground hover:bg-accent hover:text-foreground">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {!isReviewer && (
            <button type="button" onClick={onShare} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-foreground hover:bg-accent">
              <Share2 className="h-4 w-4" /> <span className="hidden sm:inline">Share</span>
            </button>
          )}
        </div>
      </div>
      {project && (
        <nav aria-label={project.name} className="flex h-11 items-stretch gap-1 overflow-x-auto border-t border-border px-3 md:hidden">
          <ProjectTabs id={project.id} />
        </nav>
      )}
    </header>
  )
}

function ProjectTabs({ id }) {
  return projectTabs(id).map((tab) => (
    <NavLink
      key={tab.to}
      to={tab.to}
      end={tab.end}
      className={({ isActive }) => cn(
        'flex shrink-0 items-center border-b-2 px-2.5 text-sm transition-colors',
        isActive ? 'border-blue-600 font-medium text-foreground dark:border-blue-400' : 'border-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {tab.label}
    </NavLink>
  ))
}

export default function AppShell() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [newProject, setNewProject] = useState(false)
  const [profile, setProfile] = useState(false)
  const [share, setShare] = useState(false)
  const [notes, setNotes] = useState([])

  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0) }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const close = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  const openShare = async () => {
    const { data } = await supabase.from('notes').select('*').eq('user_id', user.id).order('date', { ascending: false })
    setNotes(data || [])
    setShare(true)
  }

  const sidebar = (
    <Sidebar
      onNewProject={() => { setMenuOpen(false); setNewProject(true) }}
      onProfile={() => { setMenuOpen(false); setProfile(true) }}
    />
  )

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:shadow-lg">Skip to content</a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-border bg-card lg:block print:hidden">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-slate-950/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-card shadow-2xl">
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-lg p-2 text-muted-foreground hover:bg-accent"><X className="h-4 w-4" /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-60 print:pl-0">
        {isDemo && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-slate-900 px-4 py-2 text-center text-sm text-slate-200 dark:bg-slate-800 print:hidden">
            <span>You’re in the demo.<span className="hidden sm:inline"> Change anything you like, it stays in this tab.</span></span>
            <button type="button" onClick={exitDemo} className="font-medium text-white underline underline-offset-4 hover:no-underline">Leave demo</button>
          </div>
        )}
        <Topbar onMenu={() => setMenuOpen(true)} onShare={openShare} />
        {/* Keyed so moving between two projects remounts the page instead of showing stale data */}
        <main id="main" key={pathname}>
          <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
        </main>
      </div>

      <NewProjectDialog open={newProject} onClose={() => setNewProject(false)} />
      <ProfilePanel open={profile} onClose={() => setProfile(false)} notes={notes} />
      <SharePanel open={share} onClose={() => setShare(false)} notes={notes} />
    </div>
  )
}
