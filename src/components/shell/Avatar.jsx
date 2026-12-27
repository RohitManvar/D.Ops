import React from 'react'

export const displayName = (user) => user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''

export default function Avatar({ user, className = 'h-7 w-7' }) {
  const url = user?.user_metadata?.avatar_url
  return url
    ? <img src={url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
    : (
      <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white`}>
        {(displayName(user)[0] || '?').toUpperCase()}
      </span>
    )
}
