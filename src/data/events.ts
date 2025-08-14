export type EventCategory =
  | 'Logon/Logoff'
  | 'DS Access'
  | 'Account Logon'
  | 'Policy Change'
  | 'Object Access'
  | 'Detailed Tracking'
  | 'Account Management'
  | 'Privilege Use'
  | 'System'
  | 'Sysmon'
  | 'Sysmon Process'
  | 'Sysmon Network'
  | 'Sysmon Registry'

export type EventTile = {
  id: number
  displayId?: string
  short: string
  name: string
  category: EventCategory
  description: string
  tip?: string
  triageTips?: string[]
  query?: string
  queries?: { kql?: string; splunk?: string; elastic?: string }
  severity?: 'low' | 'medium' | 'high' | 'critical'
  mitre?: string[]
  channel?: 'Security' | 'Sysmon' | 'Directory Service' | 'Other'
  // [x, y, w, h] in percentage units relative to 100x100 SVG viewBox
  bbox: [number, number, number, number]
}

import full from '@/data/windows_events_periodic_table.json'

type RawEvent = {
  tcode: string
  event_id: string
  event_name: string
  category: string
  log_name?: string
  provider?: string
  audit_policy?: string
  subcategory?: string | null
  description: string
  key_fields?: string[]
  detection_ideas?: string[]
  typical_false_positives?: string[]
  mitre_attack?: string[]
  example_queries?: Record<string, string>
  notes?: string
}

function mapSeverity(n?: number): 'low' | 'medium' | 'high' | 'critical' | undefined {
  if (!n && n !== 0) return undefined
  if (n <= 1) return 'low'
  if (n === 2) return 'low'
  if (n === 3) return 'medium'
  if (n === 4) return 'high'
  return 'critical'
}

function mapChannel(ch?: string): 'Security' | 'Sysmon' | 'Directory Service' | 'Other' | undefined {
  if (!ch) return undefined
  if (/sysmon/i.test(ch)) return 'Sysmon'
  if (/security/i.test(ch)) return 'Security'
  if (/directory service/i.test(ch)) return 'Directory Service'
  return 'Other'
}

// Layout parameters (SVG viewBox units)
const TILE_W = 8
const TILE_H = 6
const GAP_X = 0.6
const GAP_Y = 0.6

// Category clusters approximating the poster layout
type Cluster = { x: number, y: number, cols: number }
const CLUSTERS: Record<string, Cluster> = {
  'Detailed Tracking': { x: 2, y: 2, cols: 1 },
  'Logon/Logoff': { x: 2, y: 2 + (TILE_H + GAP_Y) * 2 + 1, cols: 1 },
  'Account Logon': { x: 2 + (TILE_W + GAP_X) * 1.3, y: 2 + (TILE_H + GAP_Y) * 2 + 1, cols: 1 },
  'Account Management': { x: 2 + (TILE_W + GAP_X) * 3, y: 2 + (TILE_H + GAP_Y) * 2, cols: 10 },
  'DS Access': { x: 2 + (TILE_W + GAP_X) * 10, y: 2, cols: 3 },
  'Object Access': { x: 2 + (TILE_W + GAP_X) * 10, y: 2 + (TILE_H + GAP_Y) * 3, cols: 3 },
  'Privilege Use': { x: 2 + (TILE_W + GAP_X) * 12.5, y: 2 + (TILE_H + GAP_Y) * 6, cols: 2 },
  'System': { x: 2 + (TILE_W + GAP_X) * 14.5, y: 2 + (TILE_H + GAP_Y) * 4, cols: 2 },
  'Policy Change': { x: 2 + (TILE_W + GAP_X) * 7, y: 2 + (TILE_H + GAP_Y) * 6, cols: 2 },
  'Sysmon': { x: 2, y: 2 + (TILE_H + GAP_Y) * 11, cols: 16 },
}

type FullJson = { events: RawEvent[] }
const fullJson = (full as unknown as FullJson)
const rawEvents: RawEvent[] = Array.isArray(fullJson.events) ? fullJson.events : []

function normalizeCategory(c: string): EventCategory {
  if (/^sysmon/i.test(c)) return 'Sysmon'
  return (c as EventCategory)
}

function positionFor(category: string, index: number): [number, number, number, number] {
  const cluster = CLUSTERS[category] ?? { x: 2, y: 2, cols: 6 }
  const col = index % cluster.cols
  const row = Math.floor(index / cluster.cols)
  const x = cluster.x + col * (TILE_W + GAP_X)
  const y = cluster.y + row * (TILE_H + GAP_Y)
  return [x, y, TILE_W, TILE_H]
}

// Group by category and sort by numeric Event ID
const grouped = new Map<string, RawEvent[]>()
for (const e of rawEvents) {
  const cat = normalizeCategory(e.category)
  const key = cat
  if (!grouped.has(key)) grouped.set(key, [])
  grouped.get(key)!.push(e)
}
for (const [key, list] of grouped) {
  list.sort((a, b) => {
    const na = parseInt(a.event_id.replace(/[^0-9]/g, ''), 10)
    const nb = parseInt(b.event_id.replace(/[^0-9]/g, ''), 10)
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb
    return (a.tcode || a.event_name).localeCompare(b.tcode || b.event_name)
  })
  grouped.set(key, list)
}

export const events: EventTile[] = Array.from(grouped.entries()).flatMap(([cat, list]) => {
  return list.map((e, idx) => {
    const isSysmon = /^sysmon/i.test(cat)
    const numericId = parseInt(e.event_id.replace(/[^0-9]/g, ''), 10)
    const displayId = isSysmon ? `Sysmon ${numericId}` : e.event_id
    const queries = e.example_queries ?? {}
    const mitre = (e.mitre_attack ?? []).map(s => (s.match(/T[0-9.]+/)?.[0] ?? s))
    const pos = positionFor(cat, idx)
    return {
      id: Number.isFinite(numericId) ? numericId : Math.abs(displayId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 100000),
      displayId,
      short: e.tcode || (isSysmon ? `S-${numericId}` : String(numericId)),
      name: e.event_name,
      category: normalizeCategory(cat),
      description: e.description,
      tip: e.detection_ideas?.[0],
      triageTips: e.detection_ideas,
      query: (queries as any).KQL || (queries as any).kql,
      queries: { kql: (queries as any).KQL || (queries as any).kql, splunk: (queries as any).Splunk || (queries as any).splunk, elastic: (queries as any).Elastic || (queries as any).elastic },
      severity: undefined,
      mitre,
      channel: mapChannel(e.log_name),
      bbox: pos,
    }
  })
})
