import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthProvider'
import { ThemeProvider } from './context/ThemeProvider'
import { WorkspaceProvider } from './context/WorkspaceProvider'
import { ToastProvider } from './components/ui/toast'
import ProtectedRoute from './components/ProtectedRoute'
import PageLoader from './components/shell/PageLoader'
import LandingPage from './components/landing/LandingPage'

// Each page is its own chunk: the editor, charts and PDF export are large and most visits need none of them
const AppShell = lazy(() => import('./components/shell/AppShell'))
const CommandPalette = lazy(() => import('./components/CommandPalette'))
const LoginPage = lazy(() => import('./components/LoginPage'))
const PublicSharePage = lazy(() => import('./components/PublicSharePage'))
const PublicDocumentPage = lazy(() => import('./components/PublicDocumentPage'))
const HomePage = lazy(() => import('./components/home/HomePage'))
const DailyNoteApplication = lazy(() => import('./components/DailyNoteApplication'))
const ProductBacklog = lazy(() => import('./components/workspace/ProductBacklog'))
const SprintPlanning = lazy(() => import('./components/workspace/SprintPlanning'))
const WholeSprintTimeline = lazy(() => import('./components/workspace/WholeSprintTimeline'))
const KanbanBoard = lazy(() => import('./components/workspace/KanbanBoard'))
const GithubWork = lazy(() => import('./components/workspace/GithubWork'))
const AnalyticsDashboard = lazy(() => import('./components/workspace/AnalyticsDashboard'))
const DocumentHub = lazy(() => import('./components/workspace/DocumentHub'))
const WordEditor = lazy(() => import('./components/workspace/WordEditor'))
const SettingsHub = lazy(() => import('./components/workspace/SettingsHub'))
const ProjectList = lazy(() => import('./components/workspace/ProjectList'))
const ProjectDashboard = lazy(() => import('./components/workspace/ProjectDashboard'))
const ProjectGanttChart = lazy(() => import('./components/workspace/ProjectGanttChart'))
const ReviewerDashboard = lazy(() => import('./components/reviewer/ReviewerDashboard'))
const TeamRoster = lazy(() => import('./components/reviewer/TeamRoster'))

/** Signed out, "/" is the landing page; every other workspace URL asks you to sign in. */
function Workspace() {
  const { user, loading } = useAuth()
  const { '*': rest } = useParams()
  if (loading) return <PageLoader />
  if (!user && !rest) return <LandingPage />
  return (
    <ProtectedRoute>
      <WorkspaceProvider>
        <AppShell />
        <CommandPalette />
      </WorkspaceProvider>
    </ProtectedRoute>
  )
}

function Home() {
  const { isReviewer } = useAuth()
  return isReviewer ? <Navigate to="/reviewer" replace /> : <HomePage />
}

const reviewerOnly = (page) => <ProtectedRoute allowedRoles={['reviewer']}>{page}</ProtectedRoute>

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/share/:token" element={<PublicSharePage />} />
                <Route path="/doc/:token" element={<PublicDocumentPage />} />

                <Route path="/*" element={<Workspace />}>
                  <Route index element={<Home />} />
                  <Route path="daily-notes" element={<DailyNoteApplication />} />
                  <Route path="kanban" element={<KanbanBoard />} />
                  <Route path="backlog" element={<ProductBacklog />} />
                  <Route path="sprints" element={<SprintPlanning />} />
                  <Route path="whole-sprint" element={<WholeSprintTimeline />} />
                  <Route path="github-work" element={<GithubWork />} />
                  <Route path="analytics" element={<AnalyticsDashboard />} />
                  <Route path="documents" element={<DocumentHub />} />
                  <Route path="documents/:id" element={<WordEditor />} />
                  <Route path="settings" element={<SettingsHub />} />

                  <Route path="projects" element={<ProjectList />} />
                  <Route path="project/:projectId" element={<ProjectDashboard />} />
                  <Route path="project/:projectId/backlog" element={<ProductBacklog />} />
                  <Route path="project/:projectId/sprints" element={<SprintPlanning />} />
                  <Route path="project/:projectId/whole-sprint" element={<WholeSprintTimeline />} />
                  <Route path="project/:projectId/documents" element={<DocumentHub />} />
                  <Route path="project/:projectId/documents/:id" element={<WordEditor />} />
                  <Route path="project-gantt/:projectId" element={<ProjectGanttChart />} />

                  <Route path="reviewer" element={reviewerOnly(<ReviewerDashboard />)} />
                  <Route path="team" element={reviewerOnly(<TeamRoster />)} />

                  {/* Old addresses */}
                  <Route path="daily-update" element={<Navigate to="/daily-notes" replace />} />
                  <Route path="project-gantt" element={<Navigate to="/projects" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
