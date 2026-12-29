import React from 'react'
import { Check, Copy, MousePointer2 } from 'lucide-react'
import { toPlanStatus } from '@/lib/taskStatus'
import PlayButton from './PlayButton'
import { useScene } from './useScene'

function Feature({ scene, name, title, body, className = '', children }) {
  return (
    <section ref={scene.attach} className={className}>
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-balance text-2xl font-semibold leading-tight tracking-tight">{title}</h3>
        <PlayButton scene={scene} name={name} className="-mt-1" />
      </div>
      <p className="mt-2 max-w-xl text-pretty leading-relaxed text-muted-foreground">{body}</p>
      <div aria-hidden="true" className="mt-6 text-sm">{children}</div>
    </section>
  )
}

const COLUMNS = [
  { name: 'To Do', dot: 'bg-slate-400' },
  { name: 'In Progress', dot: 'bg-blue-500' },
  { name: 'Done', dot: 'bg-emerald-500' },
]
const PLAN_TONE = {
  Pending: 'bg-muted text-muted-foreground',
  Ongoing: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100',
  Completed: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
}
const card = 'rounded-lg border border-border bg-card px-2.5 py-2.5 text-[13px] leading-snug sm:px-3 sm:text-sm'

function PlanRow({ title, status, flash, hidden }) {
  return (
    <div className={`flex items-center justify-between gap-3 border-t border-border px-4 transition-[height,opacity] duration-500 ${hidden ? 'h-0 opacity-0' : 'h-12'}`}>
      <span className="truncate">{title}</span>
      <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium transition-[background-color,color,scale] duration-500 ${PLAN_TONE[status]} ${flash ? 'scale-110' : ''}`}>{status}</span>
    </div>
  )
}

/** A card moves on the board and the plan follows, then a new plan row turns up on the board. */
export function BoardScene() {
  const scene = useScene([1400, 1500, 1000, 1900, 1600, 2600])
  const { step } = scene
  const lifted = step === 1
  const status = step >= 2 ? 'Done' : 'In Progress'
  return (
    <Feature scene={scene} name="board" title="One task, on the board and in the plan" body="Drag a card to Done and its status changes in the product plan too. Add work in either place and it shows up in both.">
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="@container relative grid grid-cols-3 gap-2 sm:gap-3">
          {COLUMNS.map((c, i) => (
            <div key={c.name} className={`h-[232px] rounded-xl p-2 transition-colors duration-300 sm:p-2.5 ${lifted && i === 2 ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-slate-100 dark:bg-slate-950'}`}>
              <p className="flex items-center gap-1.5 whitespace-nowrap px-1 text-xs font-semibold sm:text-sm"><span className={`h-2 w-2 shrink-0 rounded-full ${c.dot}`} /> {c.name}</p>
              {i === 0 && (
                <div className={`mt-2.5 ${card} transition-[opacity,transform] duration-500 ${step === 5 ? 'delay-200' : '-translate-y-2 opacity-0'}`}>Write release notes</div>
              )}
              {i === 2 && <div className={`mt-2.5 ${card} text-muted-foreground`}>Match old invoice totals</div>}
            </div>
          ))}
          {/* Spans one column and slides across by one column plus the gap */}
          <div className="pointer-events-none absolute left-0 top-0 grid w-full grid-cols-3 gap-2 [--drop:114px] [--gap:0.5rem] sm:gap-3 sm:[--drop:92px] sm:[--gap:0.75rem]">
            <div
              className="col-start-2 px-2 transition-transform duration-1000 ease-[cubic-bezier(0.5,0,0.2,1)] sm:px-2.5"
              style={{ transform: step === 0 ? 'translate(0, 40px)' : `translate(calc(100% + var(--gap)), calc(var(--drop) - ${lifted ? 6 : 0}px))` }}
            >
              <div className={`relative ${card} transition-[rotate,box-shadow] duration-300 ${lifted ? 'rotate-2 shadow-xl' : ''}`}>
                Fix rounding on invoices
                <MousePointer2 className={`absolute -bottom-3 right-3 h-5 w-5 fill-foreground text-card transition-opacity duration-300 ${step <= 1 ? '' : 'opacity-0'}`} />
              </div>
            </div>
          </div>
        </div>
        <div className="self-start overflow-hidden rounded-xl border border-border bg-card">
          <p className="px-4 py-3 font-semibold">Product plan</p>
          <PlanRow title="Fix rounding on invoices" status={toPlanStatus(status)} flash={step === 2} />
          <PlanRow title="Match old invoice totals" status="Completed" />
          <PlanRow title="Write release notes" status="Pending" hidden={step < 4} />
        </div>
      </div>
    </Feature>
  )
}

const DAYS = 14
const BARS = [
  { name: 'Three screens', from: 0, to: 4, tone: 'bg-violet-200 dark:bg-violet-950', fill: 'bg-violet-400 dark:bg-violet-600' },
  { name: 'Sync queue', from: 3, to: 8, tone: 'bg-blue-200 dark:bg-blue-900', fill: 'bg-blue-400 dark:bg-blue-500' },
  { name: 'Conflicts', from: 6, to: 10, tone: 'bg-blue-200 dark:bg-blue-900', fill: 'bg-blue-400 dark:bg-blue-500' },
  { name: 'Release', from: 10, to: 13, tone: 'bg-emerald-200 dark:bg-emerald-900', fill: 'bg-emerald-400 dark:bg-emerald-600' },
]
const TIMELINE_STEPS = [900, ...Array(DAYS - 1).fill(480), 2600]
const pct = (n) => `${(n / DAYS) * 100}%`

/** Two weeks pass: bars fill as today moves across. */
export function TimelineScene() {
  const scene = useScene(TIMELINE_STEPS)
  const day = Math.min(scene.step, DAYS)
  return (
    <Feature scene={scene} name="timeline" title="See when it lands" body="Lay a project out by phase, day by day. Double-click to rename, drag to reorder, and press Ctrl+Z when you change your mind.">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="relative h-[232px]">
          <div className="absolute inset-0 grid grid-cols-2 divide-x divide-border text-xs font-medium text-muted-foreground"><span>Week 1</span><span className="pl-2">Week 2</span></div>
          {BARS.map((b, i) => (
            <div key={b.name} className={`absolute h-9 overflow-hidden rounded-md ${b.tone}`} style={{ top: 34 + i * 50, left: pct(b.from), width: pct(b.to - b.from + 1) }}>
              <div className={`absolute inset-0 origin-left transition-transform duration-[480ms] ease-linear ${b.fill}`} style={{ transform: `scaleX(${Math.min(1, Math.max(0, (day - b.from) / (b.to - b.from + 1)))})` }} />
              <span className="relative block truncate px-2.5 text-[13px] font-medium leading-9 text-slate-900 dark:text-white">{b.name}</span>
            </div>
          ))}
          <div className="absolute inset-0 transition-transform duration-[480ms] ease-linear" style={{ transform: `translateX(${pct(day)})` }}>
            <span className="absolute bottom-0 top-5 w-0.5 bg-red-500" />
          </div>
        </div>
        <p className="mt-3 flex justify-between border-t border-border pt-3 text-muted-foreground">
          <span>Atlas Mobile</span>
          <span className="tabular-nums text-foreground">{day === DAYS ? 'Beta is out' : `${DAYS - day} ${DAYS - day === 1 ? 'day' : 'days'} to beta`}</span>
        </p>
      </div>
    </Feature>
  )
}

const WORKED = [1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15, 16, 18, 21, 22, 23, 24]

/** A link is copied, then opens as a month of work on someone else's screen. */
export function ShareScene() {
  const scene = useScene([1500, 1300, 1500, 3800])
  const { step } = scene
  const copied = step >= 1
  const open = step >= 2
  return (
    <Feature scene={scene} name="share link" title="Send a link, not a login" body="Share a day, a week or a month. They open it in the browser without an account, and you choose whether they can tick tasks or only read.">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-muted-foreground">d-ops.vercel.app/share/4be1…</span>
        <span className={`flex h-9 w-[104px] items-center justify-center gap-1.5 rounded-lg font-medium text-white transition-[background-color,scale] duration-200 ${copied ? 'bg-emerald-600' : 'bg-blue-600'} ${step === 1 ? 'scale-95' : ''}`}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy link'}
        </span>
      </div>
      <div className={`mt-3 rounded-xl border border-border bg-card transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.9,0.3,1)] ${open ? '' : 'translate-y-6 opacity-0'}`}>
        <p className="flex justify-between border-b border-border px-4 py-2.5"><span className="font-semibold">February</span><span className="text-muted-foreground">Read-only view</span></p>
        <div className="grid grid-cols-7 gap-1 p-3 text-center text-xs tabular-nums">
          {Array.from({ length: 28 }, (_, i) => {
            const worked = WORKED.includes(i)
            return (
              <span key={i} className="relative grid h-8 place-items-center rounded-md text-muted-foreground">
                {worked && <span className={`absolute inset-0 rounded-md bg-emerald-100 transition-opacity duration-300 dark:bg-emerald-900 ${step === 3 ? '' : 'opacity-0'}`} style={{ transitionDelay: step === 3 ? `${i * 35}ms` : '0ms' }} />}
                <span className="relative">{i + 1}</span>
              </span>
            )
          })}
        </div>
        <p className="border-t border-border px-4 py-2.5 text-muted-foreground">{WORKED.length} days worked</p>
      </div>
    </Feature>
  )
}
