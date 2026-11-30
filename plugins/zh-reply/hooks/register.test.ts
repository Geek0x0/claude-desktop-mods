import { expect, test } from 'claude-code/testing'

test('submit adds the rule and reminder for user origins; skips peer origins', async ($, on) => {
  on('prompt.submit', (_: unknown, e: any) => ({ text: e.text, origin: e.origin, context: e.context }))

  const user: any = await $.prompt.submit({ text: 'hi', origin: { kind: 'user' } } as never)
  expect(user.context.length).toBe(1)
  expect(user.context[0]).toContain('MUST be written in Chinese')
  expect(user.context[0]).toContain('提醒')
  const peer: any = await $.prompt.submit({ text: 'hi', origin: { kind: 'peer' } } as never)
  expect(peer.context ?? []).toEqual([])
})

const EN = 'I looked at the failing build and the cause is a missing import in the config loader.'

// Wires the lower hooks; the returned fn runs a turn.complete and gives the texts the plugin submitted.
const rig = ($: any, on: any) => {
  const sent: string[] = []
  on('prompt.submit', (_: unknown, e: any) => {
    if (e.origin.kind === 'plugin') sent.push(e.text)
    return { text: e.text, origin: e.origin }
  })
  on('turn.complete', (_: unknown, e: any) => ({ text: e.answer }))
  return async (extra: object = {}, origin?: object) => {
    if (origin) await $.prompt.submit({ text: 'hi', origin } as never)
    sent.length = 0
    await $.turn.complete({ answer: EN, durationMs: 1, isAborted: false, turnId: 't', reason: 'answer', ...extra } as never)
    await new Promise(r => (globalThis as any).setTimeout(r, 20))
    return [...sent]
  }
}

test('English-only answer submits one rewrite prompt', async ($, on) => {
  const sent = await rig($, on)()
  expect(sent.length).toBe(1)
  expect(sent[0]).toContain('Chinese')
})

test('answers that pass submit nothing', async ($, on) => {
  const go = rig($, on)
  for (const m of [
    '构建失败是因为配置加载器缺少一个导入。',
    '```\n' + EN + '\n```',
    '草稿如下：\n```text\n' + EN + '\n```',
    '草稿如下：\n> ' + EN,
    'Nothing dropped.',
  ]) {
    expect((await go({ answer: m })).length).toBe(0)
  }
})

test('subagent and aborted turns submit nothing', async ($, on) => {
  const go = rig($, on)
  expect((await go({ agentId: 'a1' })).length).toBe(0)
  expect((await go({ reason: 'aborted', isAborted: true })).length).toBe(0)
})

test('peer turns and the rewrite turn itself submit nothing', async ($, on) => {
  const go = rig($, on)
  expect((await go({}, { kind: 'peer' })).length).toBe(0)
  expect((await go({}, { kind: 'plugin', name: 'zh-reply' })).length).toBe(0)
})
