import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Row, WayfinderView } from '../types'
import { buildView, parseTicket } from './tickets'
import type { Effort } from './tickets'

const PANE = 'wayfinder'
const DOCK_SHARE = 0.45
const TYPE_COLOR: Record<string, string> = {
  grilling: 'claude',
  seam: 'warning',
  prototype: 'merged',
  task: 'success',
  research: 'suggestion',
}

const view = atom({ plugin: 'wayfinder', key: 'view' } as const, null as WayfinderView | null, { shape: 'view-5' })

const roots = new Map<string, string>()

async function repoRoot($: EngineInterface): Promise<string> {
  const cwd = await $.session.cwd()
  const known = roots.get(cwd)
  if (known !== undefined) return known
  const result = await $.process.run(['git', 'rev-parse', '--show-toplevel'], { cwd, timeoutMs: 5_000 })
  const root = result.exitCode === 0 ? result.stdout.trim() : cwd
  roots.set(cwd, root)
  return root
}

async function findEfforts($: EngineInterface, root: string): Promise<Effort[]> {
  const scratch = `${root}/.scratch`
  if (!(await $.fs.exists(scratch))) return []

  const efforts: Effort[] = []
  for (const dir of (await $.fs.list(scratch)).filter(e => e.kind === 'dir').sort((a, b) => a.name.localeCompare(b.name))) {
    const entries = await $.fs.list(`${scratch}/${dir.name}`)
    // Matched by listing, not $.fs.exists: on macOS `map.md` also finds a pi effort's `MAP.md`.
    if (!entries.some(e => e.kind === 'file' && e.name === 'map.md')) continue

    const rel = `.scratch/${dir.name}`
    if (!entries.some(e => e.kind === 'dir' && e.name === 'wayfinder')) continue
    const files = (await $.fs.list(`${root}/${rel}/wayfinder`)).filter(e => e.kind === 'file' && e.name.endsWith('.md'))
    // Other skills (bug-hunt) also write `.scratch/<x>/map.md`; only a map with tickets is a wayfinder effort.
    if (files.length === 0) continue
    const tickets = await Promise.all(
      files
        .map(f => f.name)
        .sort()
        .map(async name => {
          const path = `${rel}/wayfinder/${name}`
          return parseTicket(path, (await $.fs.read(`${root}/${path}`, { as: 'text' })) as string)
        }),
    )
    efforts.push({ slug: dir.name, mapPath: `${rel}/map.md`, tickets })
  }
  return efforts
}

async function choose($: EngineInterface, prompt: string) {
  await $.ui.close({ id: PANE })
  await update($, view, () => null)
  const filled = await $.prompt.fill({ text: prompt })
  if (!filled.isFilled) $.ui.toast(`wayfinder: could not fill the prompt box. Prompt: ${prompt}`)
}

function describe(r: Exclude<Row, { kind: 'blocked' }>): { number?: string; type?: string; title: string; note?: string } {
  switch (r.kind) {
    case 'ticket':
      return { number: `#${r.number}`, type: r.type, title: r.title, note: r.claimed ? 'claimed' : undefined }
    case 'research':
      return {
        number: r.numbers.map(n => `#${n}`).join(' '),
        type: 'research',
        title: `research question${r.numbers.length === 1 ? '' : 's'}`,
        note: 'run together',
      }
    case 'handoff':
      return { title: 'Hand off to /to-spec' }
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'wayfinder-pick',
      description: 'Pick a frontier wayfinder ticket and put its /wayfinder prompt in the prompt box',
      argumentHint: '[extra instructions, or the idea for a new map]',
    })
    return next(e)
  })

  on('command.run', { command: 'wayfinder-pick' }, async ($, e) => {
    try {
      const picker = buildView(await findEfforts($, await repoRoot($)), e.args.trim())
      await update($, view, () => picker)
      await $.ui.open({
        id: PANE,
        title: 'Wayfinder',
        focus: true,
        closeOnEscape: true,
        columns: Math.floor(e.presentation.columns * DOCK_SHARE),
      })
      return {}
    } catch (error) {
      return { text: `wayfinder: ${(error as Error).message}` }
    }
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    await update($, view, () => null)
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const picker = await read($, view)
    if (!picker) return <Text dimColor>Run /wayfinder-pick.</Text>

    const first = picker.groups.flatMap(g => g.rows).find(r => r.kind !== 'blocked')
    const firstKey = first && 'key' in first ? first.key : 'chart'
    const summary = (g: { open: number; blocked: number }) =>
      g.open + g.blocked === 0 ? 'all resolved' : `${g.open} open${g.blocked ? `, ${g.blocked} blocked` : ''}`

    const row = (r: Row) => {
      if (r.kind === 'blocked')
        return (
          <Box paddingLeft={2}>
            <Text dimColor>
              {r.type}, blocked by {r.blockers.map(n => `#${n}`).join(' ')}
              {'\n'}
              #{r.number} {r.title}
            </Text>
          </Box>
        )
      const { number, type, title, note } = describe(r)
      return (
        <Box paddingLeft={2}>
          <Button key={r.key} plain autoFocus={r.key === firstKey ? true : undefined} onPress={() => choose($, r.prompt)}>
            {type ? [<Text color={TYPE_COLOR[type]}>{type}</Text>, note ? <Text dimColor>, {note}</Text> : '', '\n'] : ''}
            {number ? <Text dimColor>{number} </Text> : ''}
            {title}
          </Button>
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {picker.groups.map(g => (
          <Box flexDirection="column" gap={1}>
            <Text>
              <Text bold>{g.slug}</Text>
              <Text dimColor>  {summary(g)}</Text>
            </Text>
            {g.rows.map(row)}
          </Box>
        ))}
        <Box paddingLeft={2}>
          <Button key="chart" plain autoFocus={firstKey === 'chart' ? true : undefined} onPress={() => choose($, picker.chart)}>
            Chart a new map
          </Button>
        </Box>
        <Text dimColor>Tab or arrows move, Enter fills the prompt, Esc closes</Text>
      </Box>
    )
  })
}
