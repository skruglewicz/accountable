import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 font-semibold whitespace-nowrap transition-colors disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** The main action: one per view. */
        primary: 'bg-sea text-midnight hover:bg-sea-hover [&_svg]:size-[18px]',
        secondary: 'bg-page text-midnight hover:bg-mist',
        delete: 'bg-raspberry-ink text-white hover:bg-raspberry-ink/90',
      },
    },
    defaultVariants: { variant: 'secondary' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Looks unavailable while it works, but keeps the keyboard, which a disabled button loses. What it does must check too. */
    busy?: boolean
  }

export function Button({ className, variant, asChild = false, busy, type = 'button', ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant }), className)
  return asChild ? (
    <Slot.Root className={classes} {...props} />
  ) : (
    <button type={type} aria-disabled={busy || undefined} className={classes} {...props} />
  )
}
