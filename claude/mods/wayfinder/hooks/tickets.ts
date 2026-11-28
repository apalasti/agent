import type { Group, Row, WayfinderView } from '../types'

export interface Ticket {
  path: string
  number: number
  title: string
  type: string
  status: string
  blockedBy: number[]
}

export interface Effort {
  slug: string
  mapPath: string
  tickets: Ticket[]
}

function field(head: string, name: string): string | undefined {
  const match = head.match(new RegExp(`^\\**${name}:?\\**:?\\s*(.*)$`, 'im'))
  return match?.[1]?.trim()
}

export function parseTicket(path: string, content: string): Ticket {
  const file = path.slice(path.lastIndexOf('/') + 1).replace(/\.md$/, '')
  // Only the lines above the first section, so a `Status:` quoted in the body is not read as the ticket's.
  const head = content.split(/^## /m)[0] ?? ''
  return {
    path,
    number: Number.parseInt(file, 10),
    title: content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? file,
    type: field(head, 'Type')?.toLowerCase() ?? 'grilling',
    status: field(head, 'Status')?.toLowerCase() ?? 'open',
    blockedBy: (field(head, 'Blocked by')?.match(/\d+/g) ?? []).map(Number),
  }
}

export function partition(effort: Effort): { frontier: Ticket[]; blocked: Ticket[] } {
  const byNumber = new Map(effort.tickets.map(t => [t.number, t]))
  const unblocked = (t: Ticket) => t.blockedBy.every(n => byNumber.get(n)?.status === 'resolved')
  // `closed` is how a session marks a ticket ruled out of scope; the tracker defines no state for it.
  const open = effort.tickets.filter(t => t.status !== 'resolved' && t.status !== 'closed')
  return { frontier: open.filter(unblocked), blocked: open.filter(t => !unblocked(t)) }
}

function withArgs(prompt: string, args: string): string {
  return args ? `${prompt}\n\n${args}` : prompt
}

function group(effort: Effort, args: string): Group {
  const { frontier, blocked } = partition(effort)
  const byNumber = new Map(effort.tickets.map(t => [t.number, t]))
  const ticketRow = (t: Ticket): Row => ({
    kind: 'ticket',
    key: `ticket:${effort.slug}:${t.number}`,
    number: t.number,
    type: t.type,
    title: t.title,
    claimed: t.status === 'claimed',
    prompt: withArgs(`/wayfinder ${effort.mapPath}, ticket ${t.path}`, args),
  })

  const decisions = frontier.filter(t => t.type !== 'research')
  const research = frontier.filter(t => t.type === 'research')
  const rows: Row[] = decisions.filter(t => t.status !== 'claimed').map(ticketRow)

  if (research.length > 0) {
    const s = research.length === 1 ? '' : 's'
    rows.push({
      kind: 'research',
      key: `research:${effort.slug}`,
      numbers: research.map(t => t.number),
      prompt: withArgs(
        `/wayfinder ${effort.mapPath}, research ticket${s} ${research.map(t => t.path).join(', ')}: resolve each with its own research subagent, in parallel.`,
        args,
      ),
    })
  }
  rows.push(...decisions.filter(t => t.status === 'claimed').map(ticketRow))

  for (const t of blocked) {
    rows.push({
      kind: 'blocked',
      number: t.number,
      type: t.type,
      title: t.title,
      blockers: t.blockedBy.filter(n => byNumber.get(n)?.status !== 'resolved'),
    })
  }

  if (frontier.length === 0 && blocked.length === 0) {
    rows.push({ kind: 'handoff', key: `handoff:${effort.slug}`, prompt: withArgs(`/to-spec ${effort.mapPath}`, args) })
  }

  return { slug: effort.slug, open: frontier.length, blocked: blocked.length, rows }
}

export function buildView(efforts: Effort[], args: string): WayfinderView {
  return { groups: efforts.map(e => group(e, args)), chart: `/wayfinder ${args}` }
}
