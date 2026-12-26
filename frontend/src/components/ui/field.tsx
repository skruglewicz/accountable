import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

const input =
  'w-full rounded-[10px] bg-page px-3.5 py-2.5 text-midnight [select&]:px-2.5 [input&]:read-only:text-slate aria-invalid:bg-raspberry-tint disabled:text-slate'

/** What to spread on the input, so its label, its error and its look belong to it. */
export type FieldInput = {
  id: string
  className: string
  'aria-required'?: true
  'aria-invalid'?: true
  'aria-describedby'?: string
}

type FieldProps = {
  label: string
  required?: boolean
  error?: string
  /** For money, percentages and dates. */
  mono?: boolean
  className?: string
  children: (input: FieldInput) => ReactNode
}

export function Field({ label, required, error, mono, className, children }: FieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
        {required && (
          <span aria-hidden className="text-raspberry-ink">
            {' *'}
          </span>
        )}
      </label>
      {children({
        id,
        className: cn(input, mono && 'font-mono tracking-tight'),
        ...(required && { 'aria-required': true }),
        ...(error && { 'aria-invalid': true, 'aria-describedby': `${id}-error` }),
      })}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-raspberry-ink">
          {error}
        </p>
      )}
    </div>
  )
}
