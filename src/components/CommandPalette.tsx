import * as React from 'react'
import { createPortal } from 'react-dom'
import { useUI } from '@/state/ui'
import { events } from '@/data/events'
import { CATEGORY_COLORS, type CategoryKey } from '@/data/categories'
import { cn } from '@/lib/utils'

export function CommandPalette() {
  const ui = useUI()
  const [input, setInput] = React.useState(ui.searchText)
  const [cat, setCat] = React.useState<string | null>(ui.filterCategory)
  const [sev, setSev] = React.useState<string | null>(ui.filterSeverity)
  const [ch, setCh] = React.useState<string | null>(ui.filterChannel)

  React.useEffect(() => { setInput(ui.searchText) }, [ui.searchText])

  const results = React.useMemo(() => {
    const q = input.trim().toLowerCase()
    return events.filter(e => {
      if (cat && e.category !== cat) return false
      if (sev && e.severity !== sev) return false
      if (ch && e.channel !== ch) return false
      if (!q) return true
      const hay = [
        String(e.id), e.short, e.name, e.category, e.description,
        e.mitre?.join(' '), e.channel, e.severity,
      ].join(' ').toLowerCase()
      return hay.includes(q)
    }).slice(0, 30)
  }, [input, cat, sev, ch])

  function applyAndClose() {
    ui.setSearchText(input)
    ui.setFilterCategory(cat)
    ui.setFilterSeverity(sev as any)
    ui.setFilterChannel(ch as any)
    ui.setPaletteOpen(false)
  }

  function onSelect(id: number) {
    ui.setActiveEventId(id)
    applyAndClose()
  }

  if (!ui.isPaletteOpen || typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/50" onClick={() => ui.setPaletteOpen(false)} />
      <div className="absolute left-1/2 top-24 w-[720px] max-w-[92vw] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-background shadow-xl">
        <div className="border-b border-border p-3">
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search by ID, name, category, MITRE, description..."
            className="w-full bg-transparent outline-none placeholder:opacity-50"
          />
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <FilterChip label="Category" value={cat} setValue={setCat} options={[null, ...Object.keys(CATEGORY_COLORS)]} colorFor={(v) => v ? CATEGORY_COLORS[v as CategoryKey] : undefined} />
            <FilterChip label="Severity" value={sev} setValue={setSev} options={[null, 'low', 'medium', 'high', 'critical']} />
            <FilterChip label="Channel" value={ch} setValue={setCh} options={[null, 'Security', 'Sysmon', 'Directory Service', 'Other']} />
          </div>
        </div>
        <div className="max-h-[60vh] overflow-auto">
          {results.map((r) => (
            <button key={r.id} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-white/5" onClick={() => onSelect(r.id)}>
              <span className="text-xs opacity-70 w-20">{(r as any).displayId ?? r.id}</span>
              <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[r.category as CategoryKey] }} />
              <div className="flex-1">
                <div className="text-sm">{r.name}</div>
                <div className="text-xs opacity-70">{r.category} • {r.channel} • {r.severity?.toUpperCase()}</div>
              </div>
            </button>
          ))}
          {results.length === 0 && (
            <div className="p-6 text-center text-sm opacity-70">No results</div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border p-2 text-xs">
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={() => ui.setPaletteOpen(false)}>Close</button>
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={applyAndClose}>Apply Filters</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function FilterChip({ label, value, setValue, options, colorFor }: { label: string, value: string | null, setValue: (v: string | null) => void, options: (string | null)[], colorFor?: (v: any) => string | undefined }) {
  return (
    <div className="flex items-center gap-2">
      <span className="opacity-70">{label}:</span>
      <div className="flex items-center gap-1">
        {options.map((opt) => {
          const active = opt === value
          const color = colorFor?.(opt as any)
          return (
            <button
              key={String(opt)}
              className={cn('rounded px-2 py-0.5', active ? 'bg-white/15' : 'hover:bg-white/10')}
              style={{ border: '1px solid rgba(255,255,255,0.2)', color: color ?? undefined }}
              onClick={() => setValue(active ? null : (opt as any))}
            >
              {opt === null ? 'Any' : opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}


