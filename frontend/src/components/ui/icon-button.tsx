import type { ComponentProps } from 'react'

/** A round button with only an icon, so it needs an `aria-label`. */
export function IconButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="inline-grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-soft hover:text-ink [&_svg]:size-4"
      {...props}
    />
  )
}
