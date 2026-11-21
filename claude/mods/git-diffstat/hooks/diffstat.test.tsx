import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'git-diffstat',
  component: 'Pane',
  requestId: 'diffstat',
  props: {
    title: 'Diffstat',
    isFocused: true,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const GIT: Record<string, string> = {
  'rev-parse --show-toplevel': '/repo\n',
  'branch --show-current': 'feature\n',
  'remote': 'origin\n',
  'for-each-ref --format=%(refname:short) refs/heads': 'main\nfeature\nexperiment\n',
  'for-each-ref --format=%(refname:short) refs/remotes': 'origin\norigin/HEAD\norigin/main\n',
  'merge-base main HEAD': 'abc123\n',
  'diff --numstat -z --no-renames abc123': '10\t2\tsrc/a.ts\0003\t0\tsrc/b.ts\0-\t-\tlogo.png\0',
}

function engine($: Parameters<Parameters<typeof test>[1]>[0], on: Parameters<Parameters<typeof test>[1]>[1]) {
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => {
    const stdout = GIT[e.argv.slice(1).join(' ')]
    return { value: { exitCode: stdout === undefined ? 1 : 0, stdout: stdout ?? '', stderr: stdout === undefined ? 'unknown' : '' } }
  })
  return $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`picking a branch shows its diff tree, on ${surface}`, async ($, on) => {
    await engine($, on)
    await $.command.run({ command: 'diffstat', args: '' })

    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ key: 'branch:main' })).toBeDefined()
    expect(await ui.find({ key: 'branch:origin/main' })).toBeDefined()
    expect(await ui.find({ key: 'branch:feature' })).toBeUndefined()

    await ui.input({ key: 'filter', text: 'exp', kind: 'change' })
    expect(await ui.find({ key: 'branch:main' })).toBeUndefined()

    await ui.input({ key: 'filter', text: 'main', kind: 'change' })
    await ui.press({ key: 'branch:main' })

    expect((await ui.find({ type: 'Text', text: /main\.\.\.feature/ }))?.text).toMatch(/\+13 -2/)
    expect(await ui.find({ type: 'Text', text: /a\.ts/ })).toBeUndefined()

    await ui.press({ key: 'dir:src' })
    expect((await ui.find({ type: 'Text', text: /a\.ts/ }))?.text).toMatch(/\+10 -2/)
    expect((await ui.find({ type: 'Text', text: /logo\.png/ }))?.text).toMatch(/binary/)
    await ui.unmount()
  })
}

test('a branch argument skips the picker', async ($, on) => {
  await engine($, on)
  await $.command.run({ command: 'diffstat', args: 'main' })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ key: 'dir:src' })).toBeDefined()
  await ui.unmount()
})

test('an unknown branch reports the git error instead of opening the pane', async ($, on) => {
  await engine($, on)
  const ran = await $.command.run({ command: 'diffstat', args: 'nope' })
  expect(ran.text).toMatch(/^diffstat: /)
})
