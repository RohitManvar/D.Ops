import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Dialog from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { useWorkspace } from '@/context/WorkspaceProvider'
import { todayISO } from '@/lib/date'

function ProjectForm({ onClose }) {
  const { createProject } = useWorkspace()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', company: '', startDate: todayISO() })
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    const { data, error } = await createProject(form)
    setSaving(false)
    if (error) return addToast(`Couldn’t create the project: ${error.message}`, 'error')
    addToast('Project created', 'success')
    onClose()
    navigate(`/project/${data.id}`)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium">
        Name
        <Input required autoFocus value={form.name} onChange={set('name')} placeholder="Website redesign" className="mt-1.5 h-10 font-normal" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Client <span className="font-normal text-muted-foreground">(optional)</span>
          <Input value={form.company} onChange={set('company')} placeholder="Internal" className="mt-1.5 h-10 font-normal" />
        </label>
        <label className="block text-sm font-medium">
          Starts
          <Input type="date" value={form.startDate} onChange={set('startDate')} className="mt-1.5 h-10 font-normal" />
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="brand" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</Button>
      </div>
    </form>
  )
}

export default function NewProjectDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} title="New project">
      <ProjectForm onClose={onClose} />
    </Dialog>
  )
}
