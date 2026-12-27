const FLAG = 'dops-demo'

const hasBackend = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

/** True while this tab is running on sample data instead of the real backend. */
export const isDemo = sessionStorage.getItem(FLAG) === '1'
/** No backend configured: only the demo can work. */
export const demoOnly = !hasBackend

export function startDemo() {
  sessionStorage.setItem(FLAG, '1')
  window.location.assign('/')
}

export function exitDemo() {
  Object.keys(sessionStorage)
    .filter((k) => k.startsWith(FLAG))
    .forEach((k) => sessionStorage.removeItem(k))
  window.location.assign('/')
}

/** Keeps demo preferences from overwriting a signed-in user's saved ones. */
export const storageKey = (key) => (isDemo ? `demo:${key}` : key)
