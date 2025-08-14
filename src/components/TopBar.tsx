import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useUI } from '@/state/ui'

type TopBarProps = {
  admin: boolean
  onToggleAdmin: () => void
}

export function TopBar({ admin, onToggleAdmin }: TopBarProps) {
  const ui = useUI()
  const fileRef = React.useRef<HTMLInputElement>(null)

  function handleCsvImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    file.text().then((txt: string) => {
      const lines = txt.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean)
      const map: Record<number, number> = {}
      for (const line of lines) {
        const [idStr, countStr] = line.split(',').map((s: string) => s.trim())
        const id = Number(idStr)
        const count = Number(countStr)
        if (!Number.isFinite(id) || !Number.isFinite(count)) continue
        map[id] = count
      }
      ui.setHeatmapCounts(map)
      ui.setMode('heatmap')
      if (fileRef.current) fileRef.current.value = ''
    })
  }

  return (
    <div className="sticky top-0 z-10 w-full bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-2">
        <div className="text-sm opacity-80" data-tour-anchor="search">Interactive Poster</div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1 text-xs" data-tour-anchor="modes">
            <Button variant={ui.mode === 'normal' ? 'default' : 'outline'} size="sm" onClick={() => ui.setMode('normal')}>Normal</Button>
            <Button variant={ui.mode === 'heatmap' ? 'default' : 'outline'} size="sm" onClick={() => ui.setMode('heatmap')}>Heatmap</Button>
            <Button variant={ui.mode === 'mitre' ? 'default' : 'outline'} size="sm" onClick={() => ui.setMode('mitre')}>MITRE Map</Button>
            <Button variant={ui.mode === 'quiz' ? 'default' : 'outline'} size="sm" onClick={() => { ui.setMode('quiz'); ui.setQuizSubmitted(false); ui.setQuizSelections([]) }}>Quiz</Button>
          </div>
          {ui.mode === 'mitre' && (
            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="opacity-70">Color by</span>
              <Button variant={ui.mitreColorBy === 'tactic' ? 'default' : 'outline'} size="sm" onClick={() => ui.setMitreColorBy('tactic')}>Tactic</Button>
              <Button variant={ui.mitreColorBy === 'technique' ? 'default' : 'outline'} size="sm" onClick={() => ui.setMitreColorBy('technique')}>Technique</Button>
            </div>
          )}
          {ui.mode === 'heatmap' && (
            <div className="hidden md:flex items-center gap-2 text-xs">
              <label className="rounded border border-white/20 px-2 py-1 hover:bg-white/10 cursor-pointer">
                Import CSV
                <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
              </label>
              <Button variant="outline" size="sm" onClick={() => ui.setHeatmapCounts({})}>Clear</Button>
            </div>
          )}
          <Button variant={admin ? 'default' : 'outline'} size="sm" onClick={onToggleAdmin}>
            {admin ? 'Admin Mode: On' : 'Admin Mode: Off'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => ui.setTourStep(0)}>About</Button>
        </div>
      </div>
    </div>
  )
}


