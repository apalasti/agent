import { expect, mock, test } from 'claude-code/testing'

type Setup = { branches?: string[]; modelReply?: string }

async function engine($: any, on: any, { branches = [], modelReply = 'fix-login-bug' }: Setup = {}) {
  const ran: string[] = []
  const entered: string[] = []
  const submitted: string[] = []
  const clock = mock.clock(on)
  on('command.register', (_: unknown, e: { name: string }) => ({ value: { command: e.name } }))
  on('session.cwd', () => ({ value: '/src/app' }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('model.complete', () => ({ value: { isAnswered: true, text: modelReply, usage: {} } }))
  on('process.run', (_: unknown, e: { argv: string[] }) => {
    const args = e.argv.slice(1).join(' ')
    ran.push(args)
    if (args === 'rev-parse --show-toplevel') return { value: { exitCode: 0, stdout: '/src/app\n', stderr: '' } }
    if (args === 'remote') return { value: { exitCode: 0, stdout: 'origin\n', stderr: '' } }
    if (args.startsWith('show-ref')) {
      const exists = branches.some(b => args.endsWith(`refs/heads/${b}`))
      return { value: { exitCode: exists ? 0 : 1, stdout: '', stderr: '' } }
    }
    return { value: { exitCode: 0, stdout: '', stderr: '' } }
  })
  on('tool.call', (_: unknown, e: { tool: string; path: string }) => {
    entered.push(e.path)
    return { result: { worktreePath: e.path, message: 'ok' } }
  })
  on('prompt.submit', (_: unknown, e: { text: string }) => {
    submitted.push(e.text)
    return { text: e.text }
  })
  await $.session.start({ cwd: '/src/app', surface: 'terminal', isInteractive: true })
  return { ran, entered, submitted, clock }
}

test('names the branch from the prompt, enters the worktree and sends the prompt', async ($, on) => {
  const seen = await engine($, on, { branches: ['fix-login-bug'] })
  const out = await $.command.run({ command: 'worktree', args: 'fix the login bug on safari' })
  await seen.clock.settle()

  expect(seen.ran).toContain('worktree add -b fix-login-bug-2 /src/app-worktrees/fix-login-bug-2 HEAD')
  expect(seen.entered).toEqual(['/src/app-worktrees/fix-login-bug-2'])
  expect(seen.submitted).toEqual(['fix the login bug on safari'])
  expect(out.text).toMatch(/fix-login-bug-2/)
})

test('--branch and --from override the name and base, fetching a remote ref', async ($, on) => {
  const seen = await engine($, on)
  await $.command.run({ command: 'worktree', args: '--branch feat/x --from origin/main do the thing' })
  await seen.clock.settle()

  expect(seen.ran).toContain('fetch origin main')
  expect(seen.ran).toContain('worktree add -b feat/x /src/app-worktrees/feat-x origin/main')
  expect(seen.submitted).toEqual(['do the thing'])
})

test('an empty prompt prints usage and creates nothing', async ($, on) => {
  const seen = await engine($, on)
  const out = await $.command.run({ command: 'worktree', args: '' })

  expect(out.text).toMatch(/Usage/)
  expect(seen.entered).toEqual([])
})
