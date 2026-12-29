import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { changeMode, currentMode, type Mode } from '@/lib/mode'

const MODES = [
  { mode: 'light', name: 'Light mode', Icon: Sun },
  { mode: 'dark', name: 'Dark mode', Icon: Moon },
] as const

/** A sun and a moon side by side, with the current mode highlighted. */
export function ModeSwitch() {
  const [current, setCurrent] = useState(currentMode)

  function choose(mode: Mode) {
    changeMode(mode)
    setCurrent(mode)
  }

  return (
    <div role="group" aria-label="Color mode" className="flex gap-0.5 rounded-full bg-panel p-1">
      {MODES.map(({ mode, name, Icon }) => (
        <button
          key={mode}
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={mode === current}
          onClick={() => choose(mode)}
          className="grid size-8 place-items-center rounded-full transition-colors hover:bg-page aria-pressed:bg-selected aria-pressed:text-on-selected"
        >
          <Icon aria-hidden className="size-4" />
        </button>
      ))}
    </div>
  )
}
