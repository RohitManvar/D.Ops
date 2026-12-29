import React from 'react'
import { Check, CheckCheck, Lightbulb, MessageCircle, StickyNote, Ticket } from 'lucide-react'
import PlayButton from './PlayButton'
import { useScene } from './useScene'

// Where each task sits before it's written down: x is a share of the stage width, y is in px
const SCRAPS = [
  { text: 'Fix rounding on invoices', from: 'Team chat', icon: MessageCircle, x: 0, y: 6, tilt: -2.5, done: true },
  { text: 'Call finance about the dry run', from: 'Sticky note', icon: StickyNote, x: 18, y: 84, tilt: 3, done: true, note: true },
  { text: 'Retry sign-in on slow networks', from: 'Ticket', icon: Ticket, x: 2, y: 166, tilt: 1.5, done: true },
  { text: 'Send Priya the invite list', from: 'In your head', icon: Lightbulb, x: 16, y: 246, tilt: -3, done: false },
]

const STEPS = [
  { title: 'Your day is in four places', body: 'A chat, a sticky note, a ticket, and something you meant to remember.' },
  { title: 'Put it in one list', body: 'Add tasks as they come up. Tick them off as you go.' },
  { title: 'Send the answer', body: 'D.Ops turns the list into a message. Read it over, then send it.' },
]

function Scrap({ scrap, index, step }) {
  const { text, from, icon: Icon, x, y, tilt, done, note } = scrap
  const listed = step > 0
  const ticked = listed && done
  const wait = { transitionDelay: listed ? `${900 + index * 420}ms` : '0ms' }
  return (
    <div
      className="absolute left-0 top-0 w-[82%] transition-transform duration-700 ease-[cubic-bezier(0.3,0.9,0.3,1)]"
      style={{
        transform: listed ? `translate(-0.75rem, ${44 + index * 52}px)` : `translate(${x}cqw, ${y}px) rotate(${tilt}deg)`,
        transitionDelay: `${index * 90}ms`,
      }}
    >
      <div className={`absolute inset-0 rounded-lg border shadow-md transition-opacity duration-500 ${note ? 'border-amber-200 bg-amber-100 dark:border-amber-800 dark:bg-amber-950' : 'bg-card'} ${listed ? 'opacity-0' : ''}`} />
      <div className="relative flex items-start gap-2.5 px-3 py-3">
        <span className="relative mt-0.5 h-5 w-5 shrink-0">
          <Icon className={`absolute inset-0 h-5 w-5 text-muted-foreground transition-opacity duration-300 ${listed ? 'opacity-0' : ''}`} strokeWidth={1.75} />
          <span className={`absolute inset-0 rounded-full border-2 border-slate-400 transition-opacity duration-300 ${listed ? '' : 'opacity-0'}`} />
          <span className={`absolute inset-0 grid place-items-center rounded-full bg-emerald-600 text-white transition-[opacity,scale] duration-300 ${ticked ? '' : 'scale-50 opacity-0'}`} style={wait}>
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        </span>
        <span className="min-w-0 text-[13px] leading-6 sm:text-[15px]">
          <span className={`transition-colors duration-300 ${ticked ? 'text-muted-foreground' : ''}`} style={wait}>{text}</span>
          <span className={`block text-xs leading-4 text-muted-foreground transition-opacity duration-300 ${listed ? 'opacity-0' : ''}`}>{from}</span>
        </span>
      </div>
    </div>
  )
}

/** The question stays on screen the whole time; the last step answers it. */
function Chat({ answered }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="max-w-[85%] self-start rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5">
        What did you get done today?
        <span className="mt-0.5 block text-xs text-muted-foreground">Priya, 6:02 pm</span>
      </div>
      <div className={`origin-bottom-right self-end rounded-2xl rounded-br-sm bg-emerald-100 px-4 py-3 leading-6 text-emerald-950 transition-[opacity,transform] duration-500 ease-out dark:bg-emerald-950 dark:text-emerald-50 ${answered ? '' : 'translate-y-4 scale-95 opacity-0'}`}>
        <b className="font-semibold">Daily update</b>
        <br /><b className="font-semibold">Project:</b> Billing Revamp
        <ul className="mt-2">
          {SCRAPS.map((s, i) => (
            <li key={s.text} className={`transition-opacity duration-300 ${answered ? '' : 'opacity-0'}`} style={{ transitionDelay: answered ? `${450 + i * 260}ms` : '0ms' }}>
              {s.done ? '✅' : '⏳'} {s.text}
            </li>
          ))}
        </ul>
        <span className="mt-1 flex items-center justify-end gap-1 text-xs opacity-70">6:03 pm <CheckCheck className="h-3.5 w-3.5" /></span>
      </div>
    </div>
  )
}

export default function DayStory() {
  const scene = useScene([4200, 5200, 6500])
  const { attach, step, show } = scene
  return (
    <section ref={attach} className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
      <div className="flex items-end justify-between gap-6">
        <h2 className="max-w-xl text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">At six o’clock, someone asks what you did today</h2>
        <PlayButton scene={scene} name="daily update" />
      </div>

      <ol className="mt-8 grid gap-x-6 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => show(i)}
              aria-current={step === i ? 'step' : undefined}
              className={`h-full w-full border-t-2 py-3 text-left transition-colors duration-300 md:py-4 ${step === i ? 'border-blue-600 dark:border-blue-400' : 'border-border text-muted-foreground hover:text-foreground'}`}
            >
              <span className="block font-heading text-lg font-semibold">{s.title}</span>
              <span className="mt-1 block text-pretty text-sm leading-relaxed text-muted-foreground">{s.body}</span>
            </button>
          </li>
        ))}
      </ol>

      <div aria-hidden="true" className="mt-6 grid gap-8 rounded-2xl border border-border bg-card p-5 md:grid-cols-[1.15fr_1fr] md:gap-12 md:p-10">
        <div className="@container relative h-[320px]">
          <p className={`font-heading text-lg font-semibold transition-opacity duration-500 ${step > 0 ? 'delay-300' : 'opacity-0'}`}>Today</p>
          {SCRAPS.map((s, i) => <Scrap key={s.text} scrap={s} index={i} step={step} />)}
        </div>
        <div className="border-t border-border pt-6 md:border-l md:border-t-0 md:pl-12 md:pt-0"><Chat answered={step === 2} /></div>
      </div>
    </section>
  )
}
