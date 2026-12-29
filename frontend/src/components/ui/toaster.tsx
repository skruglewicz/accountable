import { Toaster as Sonner } from 'sonner'

/** Shows messages such as "Deal saved". Call `toast.success` or `toast.error` from sonner to send one. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-2.5 rounded-xl bg-selected px-4 py-3 font-sans text-sm font-medium text-on-selected shadow-lg',
          success: '[&_[data-icon]]:text-sea',
          error: '[&_[data-icon]]:text-marigold',
        },
      }}
    />
  )
}
