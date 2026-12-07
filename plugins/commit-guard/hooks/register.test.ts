import { expect, test } from 'claude-code/testing'

const run = ($: any, command: string) => $.tool.call({ tool: 'Bash', command })

// Stands for the engine: the Bash tool itself answers.
const wire = (on: any, answer?: string | Error) => {
  const asked: string[] = []
  on('tool.call', { tool: 'Bash' }, () => ({ result: {} }))
  on('tool.call', { tool: 'AskUserQuestion' }, (_: unknown, e: any) => {
    asked.push(e.questions[0].question)
    if (answer instanceof Error || answer === undefined) throw answer ?? new Error('dismissed')
    return { result: { answers: { [e.questions[0].question]: answer } } }
  })
  return asked
}

const denied = async ($: any, command: string) => {
  const r = await run($, command)
  return r.isError === true || r.deny !== undefined ? (r.deny ?? r.text ?? '') : undefined
}

test('docs/superpowers paths are denied for add and commit', async ($, on) => {
  wire(on)
  for (const c of [
    'git add docs/superpowers/specs/a.md',
    'git add docs/superpowers',
    'git add docs/',
    'git add docs',
    'git add ./docs/superpowers/plan.md',
    'git add /home/me/repo/docs/superpowers/x.md',
    'git add /home/me/repo/docs',
    'git commit -m msg -- docs/superpowers/x.md',
    'git commit docs/superpowers/x.md -m msg',
    'git -C /repo add docs/superpowers/x.md',
    'git add src/a.ts && git add docs/superpowers/x.md',
  ]) {
    expect(await denied($, c)).toContain('.git/info/exclude')
  }
})

test('blanket staging is denied', async ($, on) => {
  wire(on)
  for (const c of [
    'git add -A', 'git add --all', 'git add .', 'git add ./', 'git add -u', 'git add --update', 'git add -Av',
    'git commit -a -m x', 'git commit -am x', 'git commit -sam x', 'git commit --all -m x',
    'git -C sub add .', 'echo hi; git add -A', 'ls | git add .', 'git status\ngit commit -am x',
  ]) {
    expect(await denied($, c)).toContain('explicit path')
  }
})

test('explicit paths and look-alikes pass through', async ($, on) => {
  const asked = wire(on)
  for (const c of [
    'git add src/a.ts README.md',
    'git add docs/guide.md',
    'git add mydocs',
    'git add docs/superpowers-notes.md',
    'git commit -m "docs/superpowers and add -a ; git add ."',
    "git commit -m 'git add -A'",
    'git commit -m "has a flag" --amend',
    'git commit -m msg src/a.ts',
    'git add -f src/a.ts',
    'git status && git diff 2>&1 | head',
    'ls -la',
    'echo "git push" > /dev/null',
  ]) {
    expect(await denied($, c)).toBeUndefined()
  }
  expect(asked.length).toBe(0)
})

test('push and PR create/merge ask; Allow passes', async ($, on) => {
  const asked = wire(on, 'Allow')
  for (const c of ['git push origin main', 'git -C /repo push', 'gh pr create --fill', 'gh pr merge 12 --squash', 'git add a.ts && git push']) {
    expect(await denied($, c)).toBeUndefined()
  }
  expect(asked.length).toBe(5)
  expect(asked[0]).toContain('git push origin main')
  expect(asked[4]).toContain('git push')
})

test('push is denied when the user picks Deny', async ($, on) => {
  const asked = wire(on, 'Deny')
  expect(await denied($, 'git push')).toContain('did not approve')
  expect(asked.length).toBe(1)
})

test('a dismissed ask denies', async ($, on) => {
  wire(on)
  expect(await denied($, 'gh pr merge 3')).toContain('did not approve')
})

test('a deny rule wins before any ask', async ($, on) => {
  const asked = wire(on, 'Allow')
  expect(await denied($, 'git push && git add -A')).toContain('explicit path')
  expect(asked.length).toBe(0)
})

const OPTS = { options: { protectedPaths: ' secrets/, build/out ,, ' } }

test('a custom list protects each entry, its children and its ancestors', OPTS, async ($, on) => {
  wire(on)
  for (const c of [
    'git add secrets/key.pem', 'git add ./secrets/', 'git add secrets', 'git add build/out', 'git add build/out/a.js',
    'git add /home/me/repo/build/out/a.js', 'git commit -m x -- secrets/a',
    'git add build', 'git add build/*', 'git add /home/me/repo/build',
  ]) {
    const d = await denied($, c)
    expect(d).toContain('local-only')
    expect(d).toContain('.git/info/exclude')
  }
  expect(await denied($, 'git add secrets/k')).toContain('`secrets`')
  expect(await denied($, 'git add build')).toContain('`build/out`')
})

test('a custom list lets the default path and look-alikes through', OPTS, async ($, on) => {
  wire(on)
  for (const c of ['git add docs/superpowers/x.md', 'git add docs', 'git add secrets-old/a', 'git add build/output.js'])
    expect(await denied($, c)).toBeUndefined()
  expect(await denied($, 'git add -A')).toContain('explicit path')
})

test('an empty value turns path protection off', { options: { protectedPaths: '' } }, async ($, on) => {
  wire(on)
  expect(await denied($, 'git add docs/superpowers/x.md')).toBeUndefined()
  expect(await denied($, 'git add docs')).toBeUndefined()
  expect(await denied($, 'git add -A')).toContain('explicit path')
})
