import React from 'react'
import { Pause, Play } from 'lucide-react'

export default function PlayButton({ scene, name, className = '' }) {
  const Icon = scene.playing ? Pause : Play
  return (
    <button
      type="button"
      onClick={scene.toggle}
      aria-label={`${scene.playing ? 'Pause' : 'Play'} the ${name} animation`}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground ${className}`}
    >
      <Icon aria-hidden="true" className="h-4 w-4" />
    </button>
  )
}
