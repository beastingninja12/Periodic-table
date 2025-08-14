import * as React from 'react'
import { createPortal } from 'react-dom'
import { useUI } from '@/state/ui'

export function OnboardingTour() {
  const ui = useUI()
  const steps = React.useMemo(() => [
    { key: 'modes', title: 'Modes', text: 'Switch between Normal, Heatmap, MITRE Map, and Quiz.' },
    { key: 'legend', title: 'Filters', text: 'Click a category to filter tiles.' },
    { key: 'first-tile', title: 'Details', text: 'Click a tile to open the details panel with queries and MITRE tags.' },
  ], [])

  React.useEffect(() => {
    if (ui.tourStep === null) return
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') ui.setTourStep(null) }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [ui.tourStep])

  if (ui.tourStep === null || typeof document === 'undefined') return null

  const step = steps[ui.tourStep] ?? null
  if (!step) return null

  const anchor = document.querySelector(`[data-tour-anchor="${step.key}"]`) as HTMLElement | null
  const rect = anchor?.getBoundingClientRect()

  const next = () => ui.setTourStep(ui.tourStep! + 1 >= steps.length ? null : ui.tourStep! + 1)
  const prev = () => ui.setTourStep(ui.tourStep! - 1 < 0 ? null : ui.tourStep! - 1)

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-black/40" onClick={() => ui.setTourStep(null)} />
      {rect && (
        <div className="absolute rounded border border-white/30" style={{ left: rect.left - 4, top: rect.top - 4, width: rect.width + 8, height: rect.height + 8, boxShadow: '0 0 0 2px rgba(255,255,255,0.2) inset' }} />
      )}
      <div className="pointer-events-auto absolute left-1/2 top-24 w-[380px] max-w-[92vw] -translate-x-1/2 rounded-lg border border-border bg-background/95 p-3 shadow-xl backdrop-blur">
        <div className="text-sm font-medium">{step.title}</div>
        <div className="mt-1 text-xs opacity-80">{step.text}</div>
        <div className="mt-2 flex items-center justify-end gap-2 text-xs">
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={() => ui.setTourStep(null)}>Close</button>
          <div className="ml-auto" />
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={prev} disabled={ui.tourStep === 0}>Back</button>
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={next}>{ui.tourStep + 1 >= steps.length ? 'Finish' : 'Next'}</button>
        </div>
      </div>
    </div>,
    document.body
  )
}



