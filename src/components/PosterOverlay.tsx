import * as React from 'react'
import { events } from '@/data/events'
import { CATEGORY_COLORS, type CategoryKey } from '@/data/categories'
import { motion, useMotionValue, useTransform } from 'framer-motion'
import { BloomCanvas } from '@/components/BloomCanvas'
import { cn } from '@/lib/utils'
import { useUI } from '@/state/ui'
import { copyText } from '@/lib/clipboard'

type PosterOverlayProps = {
  className?: string
  admin?: boolean
}

export function PosterOverlay({ className, admin = false }: PosterOverlayProps) {
  const ui = useUI()
  const [activeId, setActiveId] = React.useState<number | null>(null)
  const [hoverId, setHoverId] = React.useState<number | null>(null)
  const [filter, setFilter] = React.useState<string | null>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [positions, setPositions] = React.useState<Record<number, [number, number, number, number]>>({})
  const dims = React.useMemo(() => {
    let maxX = 0
    let maxY = 0
    let minX = 0
    let minY = 0
    for (const ev of events) {
      const [x, y, w, h] = positions[ev.id] ?? ev.bbox
      maxX = Math.max(maxX, x + w)
      maxY = Math.max(maxY, y + h)
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
    }
    const pad = 2
    const viewWidth = Math.ceil(maxX - minX + pad)
    const viewHeight = Math.ceil(maxY - minY + pad)
    return { viewWidth, viewHeight, minX, minY }
  }, [positions])

  const categoryColumns = React.useMemo(() => {
    type Col = { x: number, width: number, name: string }
    const byCat = new Map<string, { x: number, width: number }>()
    let topY = Number.POSITIVE_INFINITY
    for (const ev of events) {
      const [x, y, w] = positions[ev.id] ?? ev.bbox
      topY = Math.min(topY, y)
      const prev = byCat.get(ev.category)
      if (!prev) byCat.set(ev.category, { x, width: w })
      else byCat.set(ev.category, { x: Math.min(prev.x, x), width: Math.max(prev.width, w) })
    }
    const cols: Col[] = Array.from(byCat.entries()).map(([name, v]) => ({ name, x: v.x, width: v.width }))
    cols.sort((a, b) => a.x - b.x)
    return { cols, topY }
  }, [positions])

  React.useEffect(() => {
    const saved = localStorage.getItem('event-positions')
    if (saved) {
      try { setPositions(JSON.parse(saved)) } catch {}
    }
  }, [])

  function snap(value: number, step = 1) {
    return Math.round(value / step) * step
  }

  function handleSave() {
    localStorage.setItem('event-positions', JSON.stringify(positions))
  }
  function handleLoad() {
    const saved = localStorage.getItem('event-positions')
    if (saved) setPositions(JSON.parse(saved))
  }
  function handleExport() {
    const data = JSON.stringify(positions, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'positions.json'
    a.click()
    URL.revokeObjectURL(url)
  }
  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    file.text().then((t) => {
      try {
        const json = JSON.parse(t)
        setPositions(json)
      } catch {}
    })
  }

  // Helpers for modes
  const heatmapMinMax = React.useMemo(() => {
    const counts = Object.values(ui.heatmapCounts)
    if (counts.length === 0) return { min: 0, max: 0 }
    return { min: Math.min(...counts), max: Math.max(...counts) }
  }, [ui.heatmapCounts])

  function hueFromString(s: string) {
    let hash = 0
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0
    return hash % 360
  }

  function colorForMitre(ev: typeof events[number]) {
    const codes = ev.mitre ?? []
    const target = ui.mitreColorBy === 'tactic' ? codes.find(c => c.startsWith('TA')) : codes.find(c => /^T(?!A)/.test(c))
    if (!target) return '#94a3b8'
    const h = hueFromString(target)
    return `hsl(${h} 85% 55%)`
  }

  function colorForHeatmap(eventId: number, fallback: string) {
    const count = ui.heatmapCounts[eventId] ?? 0
    const { min, max } = heatmapMinMax
    if (max <= min) return fallback
    const t = (count - min) / (max - min)
    const hue = 210 - 210 * Math.min(1, Math.max(0, t))
    return `hsl(${hue} 90% 55%)`
  }

  function tileColor(ev: typeof events[number]) {
    const base = CATEGORY_COLORS[ev.category as CategoryKey] ?? '#60a5fa'
    if (ui.mode === 'heatmap') return colorForHeatmap(ev.id, base)
    if (ui.mode === 'mitre') return colorForMitre(ev)
    return base
  }

  const quizCorrectSet = React.useMemo(() => new Set(
    events.filter(e => (e.mitre ?? []).some(c => c === 'TA0006' || c === 'T1003')).map(e => e.id)
  ), [])

  return (
    <div className={cn("relative mx-auto w-full max-w-[1400px]", className)}>
      <Legend filter={filter} setFilter={(v) => { setFilter(v); ui.setFilterCategory(v) }} />
      {ui.mode === 'quiz' && (
        <QuizBar
          question={ui.quizQuestion ?? { id: 'q1', text: 'Which events detect credential dumping?', mitreCode: 'TA0006' }}
          selections={ui.quizSelections}
          submitted={ui.quizSubmitted}
          onToggle={(id) => {
            const exists = ui.quizSelections.includes(id)
            const next = exists ? ui.quizSelections.filter((i) => i !== id) : [...ui.quizSelections, id]
            ui.setQuizSelections(next)
          }}
          onSubmit={() => ui.setQuizSubmitted(true)}
          onReset={() => { ui.setQuizSelections([]); ui.setQuizSubmitted(false) }}
          score={ui.quizSubmitted ? ui.quizSelections.filter(id => quizCorrectSet.has(id)).length : null}
          total={ui.quizSubmitted ? quizCorrectSet.size : null}
        />
      )}
      {admin && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={handleSave}>Save</button>
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={handleLoad}>Load</button>
          <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={handleExport}>Export JSON</button>
          <label className="rounded border border-white/20 px-2 py-1 hover:bg-white/10 cursor-pointer">
            Import JSON
            <input type="file" accept="application/json" className="hidden" onChange={handleImport} />
          </label>
          <span className="opacity-70">Drag to move, Shift+Drag on right/bottom edges to resize. Snaps to 1% grid.</span>
        </div>
      )}
      <div ref={containerRef} className="relative" style={{ aspectRatio: `${dims.viewWidth} / ${dims.viewHeight}` }}>
        {/* Bloom canvas overlay (3D) */}
        {hoverId && (() => {
          const ev = events.find(e => e.id === hoverId)!
          const [x, y, w, h] = positions[ev.id] ?? ev.bbox
          const leftPct = ((x - dims.minX) / dims.viewWidth) * 100
          const topPct = ((y - dims.minY) / dims.viewHeight) * 100
          const widthPct = (w / dims.viewWidth) * 100
          const heightPct = (h / dims.viewHeight) * 100
          return (
            <div
              className="pointer-events-none absolute"
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
                mixBlendMode: 'screen',
              }}
            >
              <BloomCanvas color={tileColor(ev)} />
            </div>
          )
        })()}

        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${dims.viewWidth} ${dims.viewHeight}`} preserveAspectRatio="xMidYMid meet">
          {/* subtle grid */}
          <g opacity={0.12}>
            {Array.from({ length: Math.floor(dims.viewWidth / 5) }).map((_, i) => (
              <line key={`v-${i+1}`} x1={(i+1)*5} y1={0} x2={(i+1)*5} y2={dims.viewHeight} stroke="white" strokeWidth={0.12} />
            ))}
            {Array.from({ length: Math.floor(dims.viewHeight / 5) }).map((_, i) => (
              <line key={`h-${i+1}`} x1={0} y1={(i+1)*5} x2={dims.viewWidth} y2={(i+1)*5} stroke="white" strokeWidth={0.12} />
            ))}
          </g>
          {/* category headers */}
          <g opacity={0.95}>
            {categoryColumns.cols.map((c) => (
              <text key={c.name} x={c.x + c.width / 2} y={Math.max(2, categoryColumns.topY - 1)} textAnchor="middle" fontSize={3} fill="currentColor" style={{ color: CATEGORY_COLORS[c.name as CategoryKey] ?? '#9ca3af' }}>
                {c.name}
              </text>
            ))}
          </g>
          {events.map((ev, idx) => {
            const { id, short, name, bbox, category } = ev
            const [x, y, w, h] = positions[id] ?? bbox
            const color = tileColor(ev)
            const matchesSearch = (() => {
              const q = ui.searchText.trim().toLowerCase()
              if (!q) return true
              const hay = [String(id), (ev as any).displayId ?? '', short, name, category, ev.description, ev.mitre?.join(' ')].join(' ').toLowerCase()
              return hay.includes(q)
            })()
            const matchesMitre = !ui.filterMitre || (ev.mitre ?? []).includes(ui.filterMitre)
            const isDimmed = (
              (!!filter && filter !== category) ||
              (ui.filterCategory && ui.filterCategory !== category) ||
              (ui.filterSeverity && ui.filterSeverity !== ev.severity) ||
              (ui.filterChannel && ui.filterChannel !== ev.channel) ||
              !matchesSearch || !matchesMitre
            )
            return (
              <Tile
                key={id}
                id={id}
                short={short}
                name={name}
                category={category}
                displayId={(ev as any).displayId ?? String(id)}
                x={x}
                y={y}
                w={w}
                h={h}
                color={color}
                isDimmed={isDimmed}
                isActive={activeId === id}
                onHover={(hover) => setHoverId(hover ? id : null)}
                onClick={() => {
                  if (ui.mode === 'quiz') {
                    const exists = ui.quizSelections.includes(id)
                    const next = exists ? ui.quizSelections.filter((i) => i !== id) : [...ui.quizSelections, id]
                    ui.setQuizSelections(next)
                  } else {
                    setActiveId(id); ui.setActiveEventId(id)
                  }
                }}
                admin={admin}
                onChange={(bb) => setPositions((p) => ({ ...p, [id]: bb }))}
                dataAnchor={idx === 0 ? 'first-tile' : undefined}
                quizSelected={ui.quizSelections.includes(id)}
                quizShowResult={ui.quizSubmitted}
                quizIsCorrect={quizCorrectSet.has(id)}
                viewWidth={dims.viewWidth}
                viewHeight={dims.viewHeight}
              />
            )
          })}
        </svg>
      </div>
      <DetailsSheet
        activeId={ui.activeEventId ?? activeId}
        onClose={() => { setActiveId(null); ui.setActiveEventId(null) }}
      />
    </div>
  )
}

type TileProps = {
  id: number
  short: string
  name: string
  category: keyof typeof CATEGORY_COLORS
  displayId: string
  x: number
  y: number
  w: number
  h: number
  color: string
  isDimmed: boolean
  isActive: boolean
  onHover: (hover: boolean) => void
  onClick: () => void
  admin?: boolean
  onChange?: (bbox: [number, number, number, number]) => void
  quizSelected?: boolean
  quizShowResult?: boolean
  quizIsCorrect?: boolean
  dataAnchor?: string
  viewWidth: number
  viewHeight: number
}

function Tile({ id, short, name, category, displayId, x, y, w, h, color, isDimmed, isActive, onHover, onClick, admin = false, onChange, quizSelected = false, quizShowResult = false, quizIsCorrect = false, dataAnchor, viewWidth, viewHeight }: TileProps) {
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const tiltX = useTransform(ry, [-50, 50], [6, -6])
  const tiltY = useTransform(rx, [-50, 50], [-6, 6])

  function handleMouseMove(e: React.MouseEvent<SVGGElement>) {
    const target = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - (target.left + target.width / 2)
    const dy = e.clientY - (target.top + target.height / 2)
    rx.set(dx)
    ry.set(dy)
  }

  const glowId = `glow-${id}`

  function handleDrag(e: React.MouseEvent<SVGGElement>) {
    if (!admin || !onChange) return
    if (e.buttons !== 1) return
    const svg = (e.currentTarget.ownerSVGElement!)
    const rect = svg.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * viewWidth
    const py = ((e.clientY - rect.top) / rect.height) * viewHeight
    // Move keeping size
    onChange([px - w / 2, py - h / 2, w, h].map(v => Math.round(v)) as [number, number, number, number])
  }

  function handleResize(e: React.MouseEvent<SVGGElement>) {
    if (!admin || !onChange) return
    if (e.buttons !== 1 || !e.shiftKey) return
    const svg = (e.currentTarget.ownerSVGElement!)
    const rect = svg.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * viewWidth
    const py = ((e.clientY - rect.top) / rect.height) * viewHeight
    const nw = Math.max(2, Math.round(px - x))
    const nh = Math.max(2, Math.round(py - y))
    onChange([x, y, nw, nh])
  }

  return (
    <motion.g
      transform={`translate(${x} ${y})`}
      data-tour-anchor={dataAnchor}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onMouseMove={handleMouseMove}
      onClick={onClick}
      onMouseDown={admin ? handleDrag : undefined}
      onMouseUp={undefined}
      onMouseOver={undefined}
      onMouseOut={undefined}
      onMouseMoveCapture={admin ? (e) => { if (e.shiftKey) handleResize(e) } : undefined}
      style={{
        transformOrigin: 'center',
      }}
      whileHover={{ scale: 1.04 }}
      transition={{ type: 'spring', stiffness: 200, damping: 18, mass: 0.4 }}
      opacity={isDimmed ? 0.35 : 1}
      cursor="pointer"
    >
      <defs>
        <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="0.6" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <foreignObject width={w} height={h} filter={`url(#${glowId})`}>
        <motion.div
          className={cn(
            "h-full w-full rounded-md border will-change-transform",
          )}
          style={{
            borderColor: quizShowResult ? (quizIsCorrect ? '#10b981' : (quizSelected ? '#ef4444' : `${color}66`)) : (quizSelected ? '#fbbf24' : `${color}88`),
            background: isActive ? `${color}18` : '#0b1220cc',
            boxShadow: `0 1px 2px #00000066, 0 0 10px ${color}22, inset 0 0 0 1px #ffffff10${quizSelected ? ', 0 0 10px rgba(251,191,36,0.35)' : ''}`,
            rotateX: tiltX as unknown as number,
            rotateY: tiltY as unknown as number,
            transformStyle: 'preserve-3d',
          }}
        >
          <div className="flex h-full w-full flex-col p-[0.8%] text-[2.8px] leading-[1.2]">
            <div className="flex items-center justify-between">
              <span className="font-semibold tracking-tight" style={{ textShadow: `0 0 2px ${color}66` }}>{short}</span>
              <span className="text-[2.0px] opacity-80">{displayId}</span>
            </div>
            <div className="mt-[0.6%] text-[2.3px] opacity-95">{name}</div>
          </div>
        </motion.div>
      </foreignObject>
      <rect x={0} y={0} width={w} height={h} fill="transparent" />
      <title>{`${id} • ${name}`}</title>
    </motion.g>
  )
}

function Sparkles({ color }: { color: string }) {
  const dots = React.useMemo(() =>
    Array.from({ length: 10 }).map((_, i) => ({
      id: i,
      x: Math.random() * 98 + 1,
      y: Math.random() * 98 + 1,
      r: Math.random() * 0.2 + 0.05,
      d: Math.random() * 2 + 1,
    })), []
  )
  return (
    <div className="pointer-events-none absolute inset-0">
      {dots.map((d) => (
        <div
          key={d.id}
          className="absolute rounded-full"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.r}vmin`,
            height: `${d.r}vmin`,
            background: color,
            filter: 'blur(0.6px) drop-shadow(0 0 2px currentColor)',
            opacity: 0.6,
            animation: `sparkle ${0.8 + d.d}s ease-in-out ${d.id * 0.12}s infinite alternate`,
          }}
        />
      ))}
      <style>{`@keyframes sparkle { from { transform: translateY(0) scale(1); opacity: .5 } to { transform: translateY(-10%) scale(1.3); opacity: 1 } }`}</style>
    </div>
  )
}

function Legend({ filter, setFilter }: { filter: string | null, setFilter: (c: string | null) => void }) {
  const entries = Object.entries(CATEGORY_COLORS)
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2" data-tour-anchor="legend">
      {entries.map(([name, color]) => {
        const active = filter === name
        return (
          <button
            key={name}
            onClick={() => setFilter(active ? null : name)}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-2 py-1 text-xs',
              active ? 'bg-white/10' : 'bg-white/5 hover:bg-white/10',
            )}
            style={{ borderColor: `${color}66`, color }}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            {name}
          </button>
        )
      })}
    </div>
  )
}

function DetailsSheet({ activeId, onClose }: { activeId: number | null, onClose: () => void }) {
  const ui = useUI()
  const ev = events.find(e => e.id === activeId)
  const color = ev ? CATEGORY_COLORS[ev.category] : undefined
  const open = !!ev
  return (
    <div data-open={open}>
      {/* lightweight sheet */}
      <div className={cn(
        'fixed inset-0 z-40 transition-opacity duration-300',
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      )} onClick={onClose} />
      <div
        className={cn(
          'fixed right-0 top-0 z-50 h-full w-[380px] max-w-[85vw] border-l border-border bg-background shadow-xl transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full'
        )}
        role="dialog"
        aria-hidden={!open}
      >
        {ev && (
          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-border p-4">
              <div>
                <div className="text-2xl font-semibold">{ev.displayId ?? ev.id} • {ev.name}</div>
                <div className="mt-2 text-sm opacity-80">{ev.description}</div>
                <div className="mt-2 text-xs opacity-80">{ev.channel} • {ev.severity?.toUpperCase()}</div>
              </div>
              <button className="text-sm opacity-70 hover:opacity-100" onClick={onClose}>Close</button>
            </div>
            <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs">
              <TabButton>Overview</TabButton>
              <TabButton>Queries</TabButton>
              <TabButton>MITRE Links</TabButton>
              <TabButton>Related Events</TabButton>
              <div className="ml-auto" />
              <BookmarkButton id={ev.id} />
            </div>
            <div className="flex-1 space-y-4 overflow-auto p-4 text-sm">
              <section>
                <div className="mb-2 font-medium">Category</div>
                <div className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                  <button className="underline-offset-2 hover:underline" style={{ color }} onClick={() => {/* filtering via UIProvider would go here */}}>
                    {ev.category}
                  </button>
                </div>
              </section>
              <section>
                <div className="mb-2 font-medium">Quick Tip</div>
                <div className="opacity-80">{ev.tip ?? 'N/A'}</div>
                {ev.triageTips && ev.triageTips.length > 1 && (
                  <ul className="mt-2 list-disc pl-5 opacity-80">
                    {ev.triageTips.slice(1).map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                )}
              </section>
              <section>
                <div className="mb-2 font-medium">Queries</div>
                <QueryRow label="KQL" query={ev.queries?.kql ?? ev.query ?? 'N/A'} />
                <QueryRow label="Elastic" query={ev.queries?.elastic ?? 'N/A'} />
                <QueryRow label="Splunk" query={ev.queries?.splunk ?? 'N/A'} />
              </section>
              <section>
                <div className="mb-2 font-medium">MITRE</div>
                <div className="flex flex-wrap gap-2">
                  {(ev.mitre ?? []).map(code => (
                    <button key={code} className="rounded border border-white/20 px-2 py-0.5 text-xs hover:bg-white/10" onClick={() => { ui.setFilterMitre(code); ui.setMode('mitre') }}>
                      {code}
                    </button>
                  ))}
                  {(!ev.mitre || ev.mitre.length === 0) && <span className="opacity-60">None</span>}
                </div>
              </section>
              <section>
                <div className="mb-2 font-medium">Raw Data</div>
                <pre className="max-h-64 overflow-auto rounded border border-white/15 bg-white/5 p-2 text-xs">
{JSON.stringify(ev, null, 2)}
                </pre>
                <div className="mt-2 text-right">
                  <button className="rounded border border-white/20 px-2 py-1 text-xs hover:bg-white/10" onClick={() => copyText(JSON.stringify(ev, null, 2))}>Copy JSON</button>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function TabButton({ children }: { children: React.ReactNode }) {
  return (
    <button className="rounded px-2 py-1 hover:bg-white/10">{children}</button>
  )
}

function BookmarkButton({ id }: { id: number }) {
  const ui = useUI()
  const active = ui.bookmarks.includes(id)
  return (
    <button
      className={cn('rounded px-2 py-1', active ? 'bg-white/15' : 'hover:bg-white/10')}
      onClick={() => ui.toggleBookmark(id)}
    >
      {active ? 'Bookmarked' : 'Bookmark'}
    </button>
  )
}

function QuizBar({ question, selections, submitted, onToggle, onSubmit, onReset, score, total }: { question: { id: string, text: string, mitreCode?: string }, selections: number[], submitted: boolean, onToggle: (id: number) => void, onSubmit: () => void, onReset: () => void, score: number | null, total: number | null }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-3 rounded-md border border-white/15 bg-white/5 p-2 text-xs">
      <span className="font-medium">Quiz:</span>
      <span>{question.text}</span>
      <div className="ml-auto flex items-center gap-2">
        {!submitted && <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={onSubmit}>Submit</button>}
        {submitted && (
          <>
            <span className="opacity-80">Score: {score}/{total}</span>
            <button className="rounded border border-white/20 px-2 py-1 hover:bg-white/10" onClick={onReset}>Try Again</button>
          </>
        )}
      </div>
    </div>
  )
}

function QueryRow({ label, query }: { label: string, query: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="opacity-70 w-16 shrink-0">{label}</span>
      <code className="flex-1 truncate rounded border border-white/15 bg-white/5 px-2 py-1">{query}</code>
      <button
        className="shrink-0 rounded border border-white/20 px-2 py-1 hover:bg-white/10"
        onClick={() => copyText(query)}
      >
        Copy
      </button>
    </div>
  )
}


