import React from 'react'
import { Brand } from '@/components/ui/Brand'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/context/ThemeProvider'
import { startDemo } from '@/lib/demo/mode'
import DayStory from './DayStory'
import { BoardScene, ShareScene, TimelineScene } from './FeatureScenes'

const REPO = 'https://github.com/RohitManvar/D.Ops'

function HomeShot() {
  const { dark } = useTheme()
  return (
    <img
      src={`/shots/home-${dark ? 'dark' : 'light'}.webp`}
      alt="D.Ops home with today’s tasks, the current sprint and recent documents"
      width="1280"
      height="800"
      className="h-auto w-full rounded-xl border border-border shadow-[0_24px_60px_-24px_rgba(16,24,48,0.35)]"
    />
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <Brand className="text-2xl" />
        <Button asChild variant="ghost"><Link to="/login">Sign in</Link></Button>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-20">
          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">Plan the work. Do the work. Skip the status meeting.</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">Daily notes, sprints, a board and documents in one workspace, so today’s update is already written when someone asks for it.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="xl" variant="brand" onClick={startDemo}>Try the live demo <ArrowRight className="ml-2 h-4 w-4" /></Button>
            <Button size="xl" variant="outline" asChild><Link to="/login?mode=signup">Create an account</Link></Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">The demo opens right away with sample projects. No sign-up.</p>
          <div className="mt-14 md:mt-16"><HomeShot /></div>
        </section>

        <div className="border-t border-border"><DayStory /></div>

        <div className="border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
            <h2 className="mb-12 text-3xl font-semibold tracking-tight md:mb-16 md:text-4xl">The rest of the project lives here too</h2>
            <BoardScene />
            <div className="mt-16 grid gap-16 md:mt-24 lg:grid-cols-2 lg:gap-14">
              <TimelineScene />
              <ShareScene />
            </div>
          </div>
        </div>

        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <h2 className="text-3xl font-semibold tracking-tight">Have a look around</h2>
          <p className="mt-2 max-w-lg text-muted-foreground">Everything works in the demo: move cards, edit documents, plan a sprint. Your changes stay in your browser tab.</p>
          <Button size="xl" variant="brand" onClick={startDemo} className="mt-6">Try the live demo <ArrowRight className="ml-2 h-4 w-4" /></Button>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm text-muted-foreground md:px-8">
          <span>Built by <a href="https://rohitmanvar.github.io" className="font-medium text-foreground hover:underline">Rohit Manvar</a></span>
          <a href={REPO} className="hover:text-foreground">Source on GitHub</a>
        </div>
      </footer>
    </div>
  )
}
