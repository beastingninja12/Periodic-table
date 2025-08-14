import * as React from 'react'

export type Severity = 'low' | 'medium' | 'high' | 'critical'
export type Channel = 'Security' | 'Sysmon' | 'Directory Service' | 'Other'

export type UIMode = 'normal' | 'heatmap' | 'mitre' | 'quiz'

type UIState = {
  filterCategory: string | null
  setFilterCategory: (v: string | null) => void
  filterSeverity: Severity | null
  setFilterSeverity: (v: Severity | null) => void
  filterChannel: Channel | null
  setFilterChannel: (v: Channel | null) => void
  filterMitre: string | null
  setFilterMitre: (v: string | null) => void

  searchText: string
  setSearchText: (v: string) => void

  activeEventId: number | null
  setActiveEventId: (id: number | null) => void

  isPaletteOpen: boolean
  setPaletteOpen: (open: boolean) => void

  bookmarks: number[]
  toggleBookmark: (id: number) => void

  // Modes
  mode: UIMode
  setMode: (m: UIMode) => void

  // Heatmap data: eventId -> count
  heatmapCounts: Record<number, number>
  setHeatmapCounts: (m: Record<number, number>) => void

  // MITRE color dimension
  mitreColorBy: 'tactic' | 'technique'
  setMitreColorBy: (v: 'tactic' | 'technique') => void

  // Quiz
  quizQuestion: { id: string, text: string, mitreCode?: string } | null
  setQuizQuestion: (q: { id: string, text: string, mitreCode?: string } | null) => void
  quizSelections: number[]
  setQuizSelections: (ids: number[]) => void
  quizSubmitted: boolean
  setQuizSubmitted: (v: boolean) => void

  // Onboarding tour
  tourStep: number | null
  setTourStep: (step: number | null) => void
}

const UIContext = React.createContext<UIState | null>(null)

export function useUI() {
  const ctx = React.useContext(UIContext)
  if (!ctx) throw new Error('useUI must be used within UIProvider')
  return ctx
}

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [filterCategory, setFilterCategory] = React.useState<string | null>(null)
  const [filterSeverity, setFilterSeverity] = React.useState<Severity | null>(null)
  const [filterChannel, setFilterChannel] = React.useState<Channel | null>(null)
  const [filterMitre, setFilterMitre] = React.useState<string | null>(null)
  const [searchText, setSearchText] = React.useState('')
  const [activeEventId, setActiveEventId] = React.useState<number | null>(null)
  const [isPaletteOpen, setPaletteOpen] = React.useState(false)
  const [bookmarks, setBookmarks] = React.useState<number[]>(() => {
    try {
      const v = localStorage.getItem('bookmarks')
      return v ? JSON.parse(v) : []
    } catch { return [] }
  })

  const [mode, setMode] = React.useState<UIMode>('normal')
  const [heatmapCounts, setHeatmapCounts] = React.useState<Record<number, number>>({})
  const [mitreColorBy, setMitreColorBy] = React.useState<'tactic' | 'technique'>('tactic')
  const [quizQuestion, setQuizQuestion] = React.useState<{ id: string, text: string, mitreCode?: string } | null>(null)
  const [quizSelections, setQuizSelections] = React.useState<number[]>([])
  const [quizSubmitted, setQuizSubmitted] = React.useState(false)
  const [tourStep, setTourStep] = React.useState<number | null>(null)

  React.useEffect(() => {
    localStorage.setItem('bookmarks', JSON.stringify(bookmarks))
  }, [bookmarks])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o: boolean) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // URL sync
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const cat = params.get('cat')
    const sev = params.get('sev') as Severity | null
    const ch = params.get('ch') as Channel | null
    const q = params.get('q')
    const m = params.get('mitre')
    const modeParam = params.get('mode') as UIMode | null
    const mitreBy = params.get('mitreBy') as ('tactic' | 'technique') | null
    if (cat) setFilterCategory(cat)
    if (sev) setFilterSeverity(sev)
    if (ch) setFilterChannel(ch)
    if (q) setSearchText(q)
    if (m) setFilterMitre(m)
    if (modeParam) setMode(modeParam)
    if (mitreBy) setMitreColorBy(mitreBy)
  }, [])

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    filterCategory ? params.set('cat', filterCategory) : params.delete('cat')
    filterSeverity ? params.set('sev', filterSeverity) : params.delete('sev')
    filterChannel ? params.set('ch', filterChannel) : params.delete('ch')
    searchText ? params.set('q', searchText) : params.delete('q')
    filterMitre ? params.set('mitre', filterMitre) : params.delete('mitre')
    mode !== 'normal' ? params.set('mode', mode) : params.delete('mode')
    params.set('mitreBy', mitreColorBy)
    const url = `${window.location.pathname}?${params.toString()}`
    window.history.replaceState(null, '', url)
  }, [filterCategory, filterSeverity, filterChannel, searchText, filterMitre, mode, mitreColorBy])

  function toggleBookmark(id: number) {
    setBookmarks((prev: number[]) => prev.includes(id) ? prev.filter((i: number) => i !== id) : [...prev, id])
  }

  const value: UIState = {
    filterCategory, setFilterCategory,
    filterSeverity, setFilterSeverity,
    filterChannel, setFilterChannel,
    filterMitre, setFilterMitre,
    searchText, setSearchText,
    activeEventId, setActiveEventId,
    isPaletteOpen, setPaletteOpen,
    bookmarks, toggleBookmark,
    mode, setMode,
    heatmapCounts, setHeatmapCounts,
    mitreColorBy, setMitreColorBy,
    quizQuestion, setQuizQuestion,
    quizSelections, setQuizSelections,
    quizSubmitted, setQuizSubmitted,
    tourStep, setTourStep,
  }

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}


