import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { DiffstatView, DirNode, TreeNode } from '../types'
import { buildTree, parseNumstat, visibleRows } from './tree'

const PANE = 'diffstat'
const MAX_BRANCHES = 50

const view = atom({ plugin: 'git-diffstat', key: 'view' } as const, { kind: 'closed' } as DiffstatView, {
  shape: 'view-1',
})

async function git($: EngineInterface, cwd: string, args: string[]): Promise<string> {
  const result = await $.process.run(['git', ...args], { cwd, timeoutMs: 30_000 })
  if (result.exitCode !== 0) throw new Error(result.stderr.trim() || `git ${args[0]} failed`)
  return result.stdout
}

async function listBranches($: EngineInterface, repo: string, current: string): Promise<string[]> {
  const refs = async (namespace: string) =>
    (await git($, repo, ['for-each-ref', '--format=%(refname:short)', namespace])).split('\n').filter(Boolean)
  const remotes = new Set((await git($, repo, ['remote'])).split('\n').filter(Boolean))

  const local = (await refs('refs/heads')).filter(name => name !== current)
  // origin/HEAD shortens to the bare remote name
  const remote = (await refs('refs/remotes')).filter(name => !remotes.has(name) && !name.endsWith('/HEAD'))
  return [...local, ...remote]
}

async function diffView($: EngineInterface, repo: string, current: string, base: string): Promise<DiffstatView> {
  const title = `${base}...${current}`
  try {
    const forkPoint = (await git($, repo, ['merge-base', base, 'HEAD'])).trim()
    const changes = parseNumstat(await git($, repo, ['diff', '--numstat', '-z', '--no-renames', forkPoint]))
    if (changes.length === 0) return { kind: 'error', message: `No changes between ${base} and ${current}` }
    return { kind: 'tree', title, root: buildTree(changes), expanded: [] }
  } catch (error) {
    return { kind: 'error', message: (error as Error).message }
  }
}

function setView($: EngineInterface, next: DiffstatView) {
  return update($, view, () => next)
}

function fuzzyMatches(items: string[], query: string): string[] {
  const needle = query.toLowerCase().replace(/\s+/g, '')
  if (!needle) return items
  return items.filter(item => {
    const hay = item.toLowerCase()
    let at = 0
    for (const ch of needle) {
      at = hay.indexOf(ch, at) + 1
      if (at === 0) return false
    }
    return true
  })
}

function fit(text: string, width: number): string {
  if (text.length <= width) return text.padEnd(width)
  return `${text.slice(0, Math.max(0, width - 1))}…`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'diffstat',
      description: 'Browse +/- line counts per folder and file against another branch',
      argumentHint: '[branch]',
    })
    return next(e)
  })

  on('command.run', { command: 'diffstat' }, async ($, e) => {
    try {
      const repo = (await git($, await $.session.cwd(), ['rev-parse', '--show-toplevel'])).trim()
      const current = (await git($, repo, ['branch', '--show-current'])).trim() || 'HEAD'
      const base = e.args.trim()

      if (base) {
        const next = await diffView($, repo, current, base)
        if (next.kind === 'error') return { text: `diffstat: ${next.message}` }
        await setView($, next)
      } else {
        const branches = await listBranches($, repo, current)
        await setView($, { kind: 'pick', repo, current, branches, filter: '' })
      }
      await $.ui.open({ id: PANE, title: 'Diffstat', focus: true, closeOnEscape: true })
      return {}
    } catch (error) {
      return { text: `diffstat: ${(error as Error).message}` }
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    const state = await read($, view)
    const width = Math.max(20, e.props.bodyColumns)

    if (state.kind === 'closed') return <Text dimColor>Run /diffstat [branch].</Text>
    if (state.kind === 'loading') return <Text dimColor>Diffing {state.title}…</Text>
    if (state.kind === 'error') return <Text color="warning">{state.message}</Text>

    if (state.kind === 'pick') {
      const { repo, current } = state
      const matches = fuzzyMatches(state.branches, state.filter)
      const choose = async (base: string) => {
        await setView($, { kind: 'loading', title: `${base}...${current}` })
        await setView($, await diffView($, repo, current, base))
      }
      return (
        <Box flexDirection="column">
          <Text bold>Compare {current} against:</Text>
          <Input
            key="filter"
            autoFocus
            placeholder="type to filter, enter picks the first match"
            value={state.filter}
            onInput={filter => void update($, view, v => (v.kind === 'pick' ? { ...v, filter } : v))}
            onSubmit={() => {
              if (matches[0]) void choose(matches[0])
            }}
          />
          {matches.length === 0 && <Text dimColor>no matching branch</Text>}
          {matches.slice(0, MAX_BRANCHES).map(branch => (
            <Button key={`branch:${branch}`} plain onPress={() => choose(branch)}>
              {branch}
            </Button>
          ))}
          {matches.length > MAX_BRANCHES && (
            <Text dimColor>
              {matches.length - MAX_BRANCHES} more; type to narrow
            </Text>
          )}
        </Box>
      )
    }

    const { root, title } = state
    const expanded = new Set(state.expanded)
    const addedWidth = String(root.added).length + 1
    const removedWidth = String(root.removed).length + 1
    const statsWidth = addedWidth + 1 + removedWidth
    const labelWidth = Math.max(1, width - statsWidth - 1)

    const stats = (node: TreeNode | DirNode) =>
      node.kind === 'file' && node.binary
        ? [<Text dimColor>{'binary'.padStart(statsWidth)}</Text>]
        : [
            <Text color="success">{`+${node.added}`.padStart(addedWidth)}</Text>,
            ' ',
            <Text color="error">{`-${node.removed}`.padStart(removedWidth)}</Text>,
          ]

    const toggle = (path: string) =>
      update($, view, v => {
        if (v.kind !== 'tree') return v
        const open = v.expanded.includes(path)
        return { ...v, expanded: open ? v.expanded.filter(p => p !== path) : [...v.expanded, path] }
      })

    return (
      <Box flexDirection="column">
        <Text>
          <Text bold>{fit(title, labelWidth)}</Text> {stats(root)}
        </Text>
        {visibleRows(root, expanded).map(({ node, depth }) => {
          const indent = '  '.repeat(depth)
          const label =
            node.kind === 'dir' ? `${indent}${expanded.has(node.path) ? '▾' : '▸'} ${node.name}/` : `${indent}  ${node.name}`
          const text = `${fit(label, labelWidth)} `
          return node.kind === 'dir' ? (
            <Button key={`dir:${node.path}`} plain onPress={() => toggle(node.path)}>
              {text}
              {stats(node)}
            </Button>
          ) : (
            <Text dimColor>
              {text}
              {stats(node)}
            </Text>
          )
        })}
        <Text dimColor>tab moves · enter expands a folder · esc closes</Text>
      </Box>
    )
  })
}
