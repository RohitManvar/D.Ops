// A small in-browser stand-in for the Supabase client, covering the calls this app
// makes. Data lives in sessionStorage, so each visitor gets their own sandbox and
// nothing reaches the real database.
import { createSeed, demoUser } from './seed'

const STORE = 'dops-demo-data'
const USER = 'dops-demo-user'

const read = (key, fallback) => {
  try {
    const raw = sessionStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch { /* corrupt or unavailable storage: start fresh */ }
  return fallback()
}

const db = read(STORE, createSeed)
let user = read(USER, () => demoUser)

const persist = (key, value) => {
  try { sessionStorage.setItem(key, JSON.stringify(value)) } catch { /* over quota: keep it in memory */ }
}

const DEFAULTS = {
  tasks: { status: 'To Do', progress: '0%' },
  sprints: { status: 'Planning' },
  approvals: { status: 'Pending' },
  notes: { pinned: false, tags: [] },
}

const compare = (a, b) => (a === b ? 0 : a == null ? 1 : b == null ? -1 : a < b ? -1 : 1)

class Query {
  constructor(table) {
    this.table = table
    this.filters = []
    this.action = 'select'
    this.sort = null
    this.max = Infinity
    this.one = false
  }

  select() { return this }
  insert(payload) { this.action = 'insert'; this.payload = payload; return this }
  update(payload) { this.action = 'update'; this.payload = payload; return this }
  upsert(payload, options) { this.action = 'upsert'; this.payload = payload; this.conflict = options?.onConflict; return this }
  delete() { this.action = 'delete'; return this }

  eq(col, v) { this.filters.push((r) => r[col] === v); return this }
  in(col, list) { this.filters.push((r) => list.includes(r[col])); return this }
  gte(col, v) { this.filters.push((r) => r[col] >= v); return this }
  lte(col, v) { this.filters.push((r) => r[col] <= v); return this }

  order(col, { ascending = true } = {}) { this.sort = { col, dir: ascending ? 1 : -1 }; return this }
  limit(n) { this.max = n; return this }
  single() { this.one = true; return this }

  run() {
    const rows = (db[this.table] ??= [])
    const matches = (r) => this.filters.every((f) => f(r))
    const create = (p) => {
      const now = new Date().toISOString()
      const row = { id: crypto.randomUUID(), created_at: now, updated_at: now, ...DEFAULTS[this.table], ...p }
      rows.push(row)
      return row
    }

    let result
    if (this.action === 'insert') {
      result = [this.payload].flat().map(create)
    } else if (this.action === 'upsert') {
      const keys = (this.conflict || 'id').split(',').map((k) => k.trim())
      result = [this.payload].flat().map((p) => {
        const existing = rows.find((r) => keys.every((k) => p[k] !== undefined && r[k] === p[k]))
        return existing ? Object.assign(existing, p) : create(p)
      })
    } else if (this.action === 'update') {
      result = rows.filter(matches)
      result.forEach((r) => Object.assign(r, this.payload))
    } else if (this.action === 'delete') {
      result = rows.filter(matches)
      db[this.table] = rows.filter((r) => !matches(r))
    } else {
      result = rows.filter(matches)
    }

    if (this.action !== 'select') persist(STORE, db)
    if (this.sort) result = [...result].sort((a, b) => compare(a[this.sort.col], b[this.sort.col]) * this.sort.dir)
    result = structuredClone(result.slice(0, this.max))

    if (!this.one) return { data: result, error: null }
    return result.length === 1
      ? { data: result[0], error: null }
      : { data: null, error: { code: 'PGRST116', message: 'Expected exactly one row' } }
  }

  then(resolve, reject) {
    return Promise.resolve().then(() => this.run()).then(resolve, reject)
  }
}

const listeners = new Set()
const unavailable = (what) => ({ data: {}, error: { message: `${what} isn’t available in the demo.` } })

export const demoClient = {
  from: (table) => new Query(table),
  auth: {
    getSession: async () => ({ data: { session: { user } }, error: null }),
    onAuthStateChange: (callback) => {
      listeners.add(callback)
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
    },
    updateUser: async ({ data, password }) => {
      if (password) return unavailable('Changing the password')
      user = { ...user, user_metadata: { ...user.user_metadata, ...data } }
      persist(USER, user)
      listeners.forEach((cb) => cb('USER_UPDATED', { user }))
      return { data: { user }, error: null }
    },
    signUp: async () => unavailable('Signing up'),
    signInWithPassword: async () => unavailable('Signing in'),
    signInWithOAuth: async () => unavailable('Connecting GitHub'),
    signOut: async () => ({ error: null }),
  },
}
