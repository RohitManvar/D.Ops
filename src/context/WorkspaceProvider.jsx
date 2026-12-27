import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useAuth } from '@/context/AuthProvider'
import { todayISO } from '@/lib/date'

const WorkspaceContext = createContext({ projects: [], loadingProjects: true })

export const useWorkspace = () => useContext(WorkspaceContext)

/** Projects are needed by the sidebar, home and project pages, so they live here once. */
export function WorkspaceProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const [projects, setProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(true)

  const refreshProjects = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('gantt_projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (!error) setProjects(data || [])
    setLoadingProjects(false)
  }, [userId])

  useEffect(() => { refreshProjects() }, [refreshProjects])

  const createProject = useCallback(async ({ name, company, startDate }) => {
    const { data, error } = await supabase.from('gantt_projects').insert({
      user_id: userId,
      name: name.trim(),
      company: company?.trim() || 'Internal',
      start_date: startDate || todayISO(),
    }).select().single()
    if (error) return { error }
    await supabase.from('gantt_data').insert({ project_id: data.id, user_id: userId, tasks_json: [] })
    setProjects((prev) => [data, ...prev])
    return { data }
  }, [userId])

  const value = useMemo(
    () => ({ projects, loadingProjects, refreshProjects, createProject }),
    [projects, loadingProjects, refreshProjects, createProject],
  )
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}
