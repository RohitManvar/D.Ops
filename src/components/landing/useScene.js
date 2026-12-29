import { useEffect, useState } from 'react'

/**
 * Plays a looping sequence of steps, each held for its duration in ms.
 * Runs only while on screen. People who prefer reduced motion see the last step, still.
 */
export function useScene(durations) {
  const [node, setNode] = useState(null)
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(still ? durations.length - 1 : 0)
  const [playing, setPlaying] = useState(!still)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])

  const hold = durations[step]
  const count = durations.length
  useEffect(() => {
    if (!playing || !visible) return
    const timer = setTimeout(() => setStep((s) => (s + 1) % count), hold)
    return () => clearTimeout(timer)
  }, [playing, visible, step, hold, count])

  return { attach: setNode, step, playing, toggle: () => setPlaying((p) => !p), show: (s) => { setStep(s); setPlaying(false) } }
}
