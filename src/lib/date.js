// Calendar dates in the user's own timezone. `toISOString()` is UTC, which shows
// yesterday's date for the first hours of the day anywhere east of Greenwich.
export const toISODate = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const todayISO = () => toISODate(new Date())

/** Parse YYYY-MM-DD as local midnight (new Date('YYYY-MM-DD') is UTC midnight). */
export const parseISODate = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (iso, days) => {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export const daysBetween = (fromISO, toISO) =>
  Math.round((parseISODate(toISO) - parseISODate(fromISO)) / 86400000)

export const formatShort = (iso) =>
  iso ? parseISODate(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''
