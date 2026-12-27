import React from 'react'

export default function PageLoader({ label = 'Loading' }) {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
