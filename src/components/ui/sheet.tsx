import * as React from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

type SheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

export function Sheet({ open, onOpenChange, children }: SheetProps) {
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onOpenChange])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 transition-opacity duration-300',
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
      )}
      aria-hidden={!open}
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => onOpenChange(false)}
      />
      {children}
    </div>,
    document.body,
  )
}

type SheetContentProps = React.HTMLAttributes<HTMLDivElement> & {
  side?: 'right' | 'left'
}

export function SheetContent({ className, side = 'right', ...props }: SheetContentProps) {
  return (
    <div
      className={cn(
        'absolute top-0 h-full w-[380px] max-w-[85vw] border-l border-border bg-background shadow-xl transition-transform duration-300 will-change-transform',
        side === 'right' ? 'right-0 translate-x-0 data-[closed=true]:translate-x-full' : 'left-0 -translate-x-0 data-[closed=true]:-translate-x-full',
        className,
      )}
      {...props}
    />
  )
}

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4 border-b border-border', className)} {...props} />
}

export function SheetTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-xl font-semibold', className)} {...props} />
}

export function SheetDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm opacity-80', className)} {...props} />
}


