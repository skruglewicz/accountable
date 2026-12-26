import { X } from 'lucide-react'
import { Dialog as Radix } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'

type DialogProps = {
  title: string
  description?: string
  onClose: () => void
  /** Where the keyboard goes once it's closed. Left out, it's the button that opened it. */
  onCloseAutoFocus?: ComponentProps<typeof Radix.Content>['onCloseAutoFocus']
  children: ReactNode
}

/** A question or a form over the page. Escape closes it, but a stray click outside doesn't, so typing isn't lost. */
export function Dialog({ title, description, onClose, onCloseAutoFocus, children }: DialogProps) {
  return (
    <Radix.Root open onOpenChange={(open) => !open && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-midnight/50 p-6">
          <Radix.Content
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={onCloseAutoFocus}
            {...(!description && { 'aria-describedby': undefined })}
            className="relative w-full max-w-[520px] rounded-2xl bg-white p-7 outline-none"
          >
            <Radix.Title className="pr-10 text-xl font-semibold tracking-tight">{title}</Radix.Title>
            {description && <Radix.Description className="mt-1.5 text-slate">{description}</Radix.Description>}
            <div className="mt-5">{children}</div>
            <Radix.Close
              aria-label="Close"
              className="absolute top-5 right-5 grid size-9 place-items-center rounded-full transition-colors hover:bg-page"
            >
              <X aria-hidden className="size-4.5" />
            </Radix.Close>
          </Radix.Content>
        </Radix.Overlay>
      </Radix.Portal>
    </Radix.Root>
  )
}
