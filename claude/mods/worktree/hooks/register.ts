import type { EngineInterface, Register } from 'claude-code'

const USAGE = 'Usage: /worktree [--branch <name>] [--from <ref>] <prompt>'
const MAX_LENGTH = 40
const NAMING_PROMPT =
  'You name git branches. Given a task description, reply with one short kebab-case branch name (2-5 words, lowercase ASCII letters, digits and hyphens, no prefix like feature/). Reply with the name only.'

interface Args {
  branch?: string
  from?: string
  prompt: string
}

function parseArgs(raw: string): Args {
  const tokens = raw.trim().split(/(\s+)/)
  const args: Args = { prompt: '' }
  const rest: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const flag = tokens[i] === '--branch' ? 'branch' : tokens[i] === '--from' ? 'from' : undefined
    const value = tokens[i + 2]
    if (flag && value) {
      args[flag] = value
      i += 3
    } else rest.push(tokens[i] ?? '')
  }
  args.prompt = rest.join('').trim()
  return args
}

function slugify(text: string) {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug.length <= MAX_LENGTH) return slug
  const cut = slug.slice(0, MAX_LENGTH)
  return cut.includes('-') ? cut.slice(0, cut.lastIndexOf('-')) : cut
}

function heuristicBranchName(prompt: string) {
  return slugify(prompt.split(/\s+/).slice(0, 5).join(' ')) || 'task'
}

async function branchNameFromPrompt($: EngineInterface, prompt: string) {
  try {
    const reply = await $.model.complete({
      model: 'haiku',
      system: NAMING_PROMPT,
      prompt: prompt.slice(0, 4000),
      maxTokens: 64,
      effort: 'low',
      timeoutMs: 20_000,
    })
    if (!reply.isAnswered) return heuristicBranchName(prompt)
    return slugify(reply.text.trim().split(/\s+/).pop() ?? '') || heuristicBranchName(prompt)
  } catch {
    return heuristicBranchName(prompt)
  }
}

async function git($: EngineInterface, cwd: string, args: string[], timeoutMs = 60_000) {
  const res = await $.process.run(['git', ...args], { cwd, timeoutMs })
  if (res.exitCode !== 0) throw new Error(`git ${args.join(' ')} failed:\n${(res.stderr || res.stdout).trim()}`)
  return res.stdout.trim()
}

async function succeeds($: EngineInterface, cwd: string, args: string[]) {
  return (await $.process.run(['git', ...args], { cwd })).exitCode === 0
}

async function hasGtr($: EngineInterface, repoRoot: string) {
  if (!(await $.fs.exists(`${repoRoot}/.gtrconfig`))) return false
  return succeeds($, repoRoot, ['gtr', 'version'])
}

/** Fetches `ref` from its remote when it names a remote-tracking branch such as `origin/main`. */
async function fetchRef($: EngineInterface, repoRoot: string, ref: string) {
  const remotes = (await git($, repoRoot, ['remote'])).split('\n').filter(Boolean)
  const remote = remotes.filter(r => ref.startsWith(`${r}/`)).sort((a, b) => b.length - a.length)[0]
  if (remote) await git($, repoRoot, ['fetch', remote, ref.slice(remote.length + 1)])
}

async function commitTime($: EngineInterface, repoRoot: string, ref: string) {
  if (!(await succeeds($, repoRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]))) return undefined
  return Number(await git($, repoRoot, ['log', '-1', '--format=%ct', ref]))
}

// origin/HEAD can name a long-dead default branch, so the freshest candidate wins.
async function defaultBase($: EngineInterface, repoRoot: string) {
  const remotes = (await git($, repoRoot, ['remote'])).split('\n').filter(Boolean)
  const remote = remotes.includes('origin') ? 'origin' : remotes[0]
  if (!remote) return 'HEAD'
  const head = await git($, repoRoot, ['symbolic-ref', '--short', `refs/remotes/${remote}/HEAD`]).catch(() => undefined)
  const names = [...new Set([head, `${remote}/main`, `${remote}/master`].filter((r): r is string => !!r))]
  const known: string[] = []
  for (const ref of names) if ((await commitTime($, repoRoot, ref)) !== undefined) known.push(ref)
  if (known.length === 0) return 'HEAD'
  await git($, repoRoot, ['fetch', remote, ...known.map(r => r.slice(remote.length + 1))]).catch((err: Error) =>
    $.ui.toast(`Fetch failed, using local refs: ${err.message}`),
  )
  let best = known[0]!
  let bestTime = -Infinity
  for (const ref of known) {
    const time = (await commitTime($, repoRoot, ref)) ?? -Infinity
    if (time > bestTime) [best, bestTime] = [ref, time]
  }
  return best
}

async function uniqueBranch($: EngineInterface, repoRoot: string, base: string) {
  let branch = base
  for (let n = 2; await succeeds($, repoRoot, ['show-ref', '--verify', '--quiet', `refs/heads/${branch}`]); n++) {
    branch = `${base}-${n}`
  }
  return branch
}

async function createWorktree($: EngineInterface, repoRoot: string, branch: string, from: string) {
  if (await hasGtr($, repoRoot)) {
    // gtr runs the repo's setup hooks, which can take minutes.
    const created = await $.process.run(['git', 'gtr', 'new', branch, '--from', from, '--yes'], {
      cwd: repoRoot,
      timeoutMs: 600_000,
    })
    if (created.exitCode !== 0) {
      // gtr exits non-zero when a setup hook fails, after it has already made the worktree.
      const dest = await git($, repoRoot, ['gtr', 'go', branch]).catch(() => undefined)
      if (!dest) throw new Error(`git gtr new ${branch} failed:\n${(created.stderr || created.stdout).trim()}`)
      $.ui.toast(`gtr setup hook failed for ${branch}; continuing in the worktree`)
      return dest
    }
    return git($, repoRoot, ['gtr', 'go', branch])
  }
  const parent = repoRoot.slice(0, repoRoot.lastIndexOf('/'))
  const name = repoRoot.slice(repoRoot.lastIndexOf('/') + 1)
  const dest = `${parent}/${name}-worktrees/${branch.replace(/\//g, '-')}`
  await git($, repoRoot, ['worktree', 'add', '-b', branch, dest, from])
  return dest
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'worktree',
      description: 'Create a git worktree named from the prompt, move this session into it and send the prompt',
      argumentHint: '[--branch <name>] [--from <ref>] <prompt>',
    })
    return next(e)
  })

  on('command.run', { command: 'worktree' }, async ($, e) => {
    const args = parseArgs(e.args)
    if (!args.prompt) return { text: `Empty prompt. ${USAGE}` }

    const progress = (step: string) => $.ui.status(`⏳ /worktree: ${step}`)
    let dest: string
    let branch: string
    let base: string
    try {
      progress('naming branch…')
      const repoRoot = await git($, await $.session.cwd(), ['rev-parse', '--show-toplevel'])
      branch = await uniqueBranch($, repoRoot, args.branch ?? (await branchNameFromPrompt($, args.prompt)))
      if (args.from) {
        progress(`fetching ${args.from}…`)
        await fetchRef($, repoRoot, args.from).catch((err: Error) =>
          $.ui.toast(`Fetch failed, using local ${args.from}: ${err.message}`),
        )
        base = args.from
      } else {
        progress('finding the freshest base branch…')
        base = await defaultBase($, repoRoot)
      }
      progress(`creating worktree ${branch} from ${base}…`)
      dest = await createWorktree($, repoRoot, branch, base)
    } catch (err) {
      return { text: `worktree: ${(err as Error).message}` }
    } finally {
      $.ui.status(undefined)
    }

    const entered = await $.tool.call({ tool: 'EnterWorktree', path: dest })
    if (entered.deny || entered.isError) {
      return { text: `worktree: created ${dest} on ${branch} but could not enter it: ${entered.deny ?? entered.text}` }
    }
    // Submitting inside command.run would wait on the command itself.
    $.clock.after(0, () => void $.prompt.submit({ text: args.prompt }))
    return { text: `Moved into ${dest} on branch ${branch}, based on ${base}.` }
  })
}
