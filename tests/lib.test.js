import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, daysBetween, toISODate, todayISO } from '../src/lib/date'
import { BOARD_COLUMNS, PLAN_STATUSES, toBoardColumn, toPlanStatus } from '../src/lib/taskStatus'

describe('dates', () => {
  it('uses the local day, not the UTC day', () => {
    // 1 March, 02:00 in India is still 28 February in UTC (tests run with TZ=Asia/Kolkata)
    vi.useFakeTimers({ now: new Date('2026-02-28T20:30:00Z') })
    expect(todayISO()).toBe('2026-03-01')
    vi.useRealTimers()
  })

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-12-27', '2027-01-01')).toBe(5)
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('task status', () => {
  it('gives every plan status a board column and every column a plan status', () => {
    PLAN_STATUSES.forEach((s) => expect(BOARD_COLUMNS).toContain(toBoardColumn(s)))
    BOARD_COLUMNS.forEach((s) => expect(PLAN_STATUSES).toContain(toPlanStatus(s)))
  })

  it('keeps finished and unknown tasks where people expect them', () => {
    expect(toBoardColumn('Completed')).toBe('Done')
    expect(toPlanStatus('Done')).toBe('Completed')
    expect(toBoardColumn(null)).toBe('To Do')
  })
})

describe('demo client', () => {
  let client
  beforeEach(async () => {
    const data = new Map()
    vi.stubGlobal('sessionStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) })
    vi.resetModules()
    client = (await import('../src/lib/demo/client')).demoClient
  })

  it('filters, sorts and limits', async () => {
    const { data } = await client.from('notes').select('*').eq('user_id', 'demo-user').order('date', { ascending: false }).limit(2)
    expect(data).toHaveLength(2)
    expect(data[0].date > data[1].date).toBe(true)
  })

  it('inserts, updates and deletes', async () => {
    const { data: task } = await client.from('tasks').insert({ title: 'Test' }).select().single()
    expect(task.status).toBe('To Do')
    await client.from('tasks').update({ status: 'Done' }).eq('id', task.id)
    expect((await client.from('tasks').select('*').eq('id', task.id).single()).data.status).toBe('Done')
    await client.from('tasks').delete().eq('id', task.id)
    expect((await client.from('tasks').select('*').eq('id', task.id).single()).error.code).toBe('PGRST116')
  })

  it('hands out copies, so changing a result cannot change stored data', async () => {
    const first = await client.from('tasks').select('*').eq('id', 'task-1').single()
    first.data.title = 'changed'
    expect((await client.from('tasks').select('*').eq('id', 'task-1').single()).data.title).not.toBe('changed')
  })
})
