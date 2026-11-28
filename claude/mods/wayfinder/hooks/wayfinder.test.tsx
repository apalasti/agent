import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'wayfinder',
  component: 'Pane',
  requestId: 'wayfinder',
  props: {
    title: 'Wayfinder',
    isFocused: true,
    bodyColumns: 70,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const FILES: Record<string, string> = {
  '/repo/.scratch/search/map.md': '# Search\n',
  '/repo/.scratch/search/wayfinder/01-index.md':
    '# Which index backs search\n\nType: research\nStatus: resolved\n\n## Question\n',
  '/repo/.scratch/search/wayfinder/02-api.md': '# Search API shape\n\nType: seam\nBlocked by: 01\n\n## Question\nStatus: resolved\n',
  '/repo/.scratch/search/wayfinder/03-ranking.md': '# Ranking rules\n\nType: grilling\nBlocked by: 02\n\n## Question\n',
  '/repo/.scratch/search/wayfinder/04-vendor.md': '# Vendor pricing\n\nType: research\n\n## Question\n',
  '/repo/.scratch/search/wayfinder/05-ui.md': '# Results page\n\nType: prototype\nStatus: claimed\n\n## Question\n',
  '/repo/.scratch/search/wayfinder/06-voice.md': '# Voice input\n\nType: grilling\nStatus: closed\n\n## Question\n',
  '/repo/.scratch/search/wayfinder/07-filters.md': '# Filters\n\nType: grilling\nStatus: closed\nBlocked by: 05\n\n## Question\n',
  '/repo/.scratch/done/map.md': '# Done\n',
  '/repo/.scratch/done/wayfinder/01-only.md': '# Only question\n\nType: grilling\nStatus: resolved\n',
  '/repo/.scratch/pi-effort/MAP.md': '# pi map\n',
  '/repo/.scratch/bug-hunt/map.md': '# Bug hunt map\n\n## Intent\n',
  '/repo/.scratch/bug-hunt/candidates.md': '# Candidates\n',
}

function list(path: string) {
  const names = new Map<string, 'file' | 'dir'>()
  for (const file of Object.keys(FILES)) {
    if (!file.startsWith(`${path}/`)) continue
    const [name, ...rest] = file.slice(path.length + 1).split('/')
    names.set(name!, rest.length ? 'dir' : 'file')
  }
  return [...names].map(([name, kind]) => ({ name, kind, size: 0, mtimeMs: 0, isLink: false }))
}

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>

function engine($: Parameters<Body>[0], on: Parameters<Body>[1]) {
  const filled: string[] = []
  const opened: { columns?: number }[] = []
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', () => ({
    value: { exitCode: 0, stdout: '/repo\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))
  on('fs.exists', (_, e) => ({ value: list(e.path).length > 0 || e.path in FILES }))
  on('fs.list', (_, e) => ({ value: list(e.path) }))
  on('fs.read', (_, e) => ({ value: FILES[e.path] ?? '' }))
  on('ui.open', (_, e) => {
    opened.push(e)
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('prompt.fill', (_, e) => {
    filled.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  return { filled, opened, started: $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true }) }
}

function pick($: Parameters<Body>[0], args: string) {
  return $.command.run({
    command: 'wayfinder-pick',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: true, columns: 160 },
  })
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the pane groups the frontier by effort and fills the prompt for the picked row, on ${surface}`, async ($, on) => {
    const { filled, opened, started } = engine($, on)
    await started
    await pick($, '')
    expect(opened[0]?.columns).toBe(72)

    const ui = await $.ui.mount({ ...PANE, surface })
    const text = async (key: string) => (await ui.find({ key }))?.text

    expect(await ui.find({ type: 'Text', text: /search\s+3 open, 1 blocked/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /done\s+all resolved/ })).toBeDefined()
    expect(await text('ticket:search:2')).toMatch(/^seam\s+#2 Search API shape$/)
    expect(await text('research:search')).toMatch(/^research, run together\s+#4 research question$/)
    expect(await text('ticket:search:5')).toMatch(/^prototype, claimed\s+#5 Results page$/)
    expect(await text('handoff:done')).toBe('Hand off to /to-spec')

    expect(await ui.find({ key: 'ticket:search:3' })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /grilling, blocked by #2\s+#3 Ranking rules/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Voice input|Filters|bug-hunt|pi-effort/ })).toBeUndefined()

    await ui.press({ key: 'ticket:search:2' })
    expect(filled).toEqual(['/wayfinder .scratch/search/map.md, ticket .scratch/search/wayfinder/02-api.md'])
    expect(await ui.find({ key: 'chart' })).toBeUndefined()
    await ui.unmount()
  })
}

test('arguments ride along as extra instructions, or as the idea for a new map', async ($, on) => {
  const { filled, started } = engine($, on)
  await started
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  await pick($, 'keep it short')
  await ui.press({ key: 'handoff:done' })
  expect(filled).toEqual(['/to-spec .scratch/done/map.md\n\nkeep it short'])

  await pick($, 'a search page')
  await ui.press({ key: 'chart' })
  expect(filled[1]).toBe('/wayfinder a search page')
  await ui.unmount()
})
