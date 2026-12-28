import React from 'react'

/** The Daywright mark: a D built from three stacked tasks, with today in blue. Takes the text colour. */
export function LogoMark({ className = '' }) {
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <path fill="currentColor" d="M0 0h20a20 20 0 0 1 17.86 11H0zM0 29h37.86A20 20 0 0 1 20 40H0z" />
      <path className="fill-blue-500" d="M0 14.5h39.23a20 20 0 0 1 0 11H0z" />
    </svg>
  )
}

/** Mark and name side by side. Size it with the font size. */
export function Brand({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-[0.45em] font-heading font-semibold tracking-tight ${className}`}>
      <LogoMark className="h-[0.95em] w-[0.95em]" /> Daywright
    </span>
  )
}
