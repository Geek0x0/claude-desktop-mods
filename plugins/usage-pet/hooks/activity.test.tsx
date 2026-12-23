import { expect, test } from 'claude-code/testing'

import { canReplaceActivity, iconForTool, isFrustrated, isFrustratedPrompt, isReviewCommand, isReviewSkill, reactionForToolResult, updateTantrumWindow } from './activity'

test('工具图标：各工具家族使用对应像素图标，未知工具使用转圈图标', () => {
  expect(['Bash', 'PowerShell'].map(iconForTool)).toEqual(['terminal', 'terminal'])
  expect(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].map(iconForTool)).toEqual(['pencil', 'pencil', 'pencil', 'pencil'])
  expect(['Read', 'Grep', 'Glob'].map(iconForTool)).toEqual(['magnifier', 'magnifier', 'magnifier'])
  expect(['WebFetch', 'WebSearch'].map(iconForTool)).toEqual(['globe', 'globe'])
  expect(['Agent', 'Task'].map(iconForTool)).toEqual(['bolt', 'bolt'])
  expect(iconForTool('mcp__calendar__search')).toBe('mini')
  expect(iconForTool('CustomTool')).toBe('spinner')
})

test('活动优先级：高优先级状态保留，工作状态覆盖完成、睡眠和空闲', () => {
  expect(canReplaceActivity({ kind: 'needs-you' }, 'reaction')).toBe(false)
  expect(canReplaceActivity({ kind: 'reaction' }, 'compacting')).toBe(false)
  expect(canReplaceActivity({ kind: 'compacting' }, 'working')).toBe(false)
  expect(canReplaceActivity({ kind: 'done' }, 'working')).toBe(true)
  expect(canReplaceActivity({ kind: 'sleep' }, 'working')).toBe(true)
  expect(canReplaceActivity({ kind: 'idle' }, 'working')).toBe(true)
  expect(canReplaceActivity({ kind: 'working' }, 'idle')).toBe(false)
})

test('测试命令：测试结果区分通过和失败，安装测试工具不算测试', () => {
  expect(reactionForToolResult('Bash', 'npm test', { result: { stdout: '4 passed', exitCode: 0 } })).toBe('test-pass')
  expect(reactionForToolResult('PowerShell', 'pytest', { result: { stdout: '2 failed', exitCode: 0 } })).toBe('test-fail')
  expect(reactionForToolResult('Bash', 'cargo test', { result: { stdout: '', exitCode: 1 } })).toBe('test-fail')
  expect(reactionForToolResult('Bash', 'vitest', { result: {}, isError: true })).toBe('test-fail')
  expect(reactionForToolResult('Bash', 'npm install vitest', { result: { stdout: 'added 1 package', exitCode: 0 } })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'npm install vitest', { result: {}, isError: true })).toBe('oops')
  expect(reactionForToolResult('Bash', 'pip install pytest', { result: { stdout: 'installed', exitCode: 0 } })).toBe(undefined)
  expect(reactionForToolResult('Read', 'npm test', { result: { stdout: '4 passed', exitCode: 0 } })).toBe(undefined)
})

test('测试命令位置：只在 shell 命令位置识别测试运行器', () => {
  const passed = { result: { exitCode: 0 } }
  for (const command of ['npm test', 'npm run test:unit', 'cd x && pytest -q', 'cd x\npytest -q', 'CI=1 npx vitest run', 'pnpm exec vitest run', 'uv run pytest -q', 'uv run -- pytest -q']) {
    expect(reactionForToolResult('Bash', command, passed)).toBe('test-pass')
  }
  for (const command of [
    'cat jest.config.js',
    'ls pytest.ini',
    'git commit -m "vitest"',
    'grep -r "go test" .',
    'echo "npm test; pytest"',
    'npm install vitest',
  ]) {
    expect(reactionForToolResult('Bash', command, passed)).toBe(undefined)
  }
})

test('测试命令：rtk 包装和 heredoc 正文', () => {
  const passed = { result: { exitCode: 0 } }
  for (const command of ['rtk npm test', 'rtk proxy pytest -q', 'cat <<EOF > a.txt\nhello\nEOF\nnpm test', "cat <<'EOF'\ndon't\nEOF\nnpm test"]) {
    expect(reactionForToolResult('Bash', command, passed)).toBe('test-pass')
  }
  for (const command of ['cat <<EOF\nnpm test\nEOF', "cat <<'EOF' > a\npytest\nEOF", 'cat <<-"EOF"\n\tnpm test\n\tEOF', 'cat <<EOF\nnpm test']) {
    expect(reactionForToolResult('Bash', command, passed)).toBe(undefined)
  }
  // a here-string is not a heredoc
  expect(reactionForToolResult('Bash', 'cat <<< x\nnpm test', passed)).toBe('test-pass')
})

test('推送：只在真的推出去了的 git push 之后出现 pushed', () => {
  const ok = { result: { stdout: '', stderr: '   20c4518..4f203c6  HEAD -> main\n', exitCode: 0 } }
  for (const command of [
    'git push', 'git push origin HEAD:main', 'git push -u origin feat', 'git -C dir push', 'git -c a=b push', 'git --no-pager push',
    'git -C "my dir" push', 'git --git-dir /x push', 'rtk git push', 'rtk proxy git push', 'GIT_SSH=x git push', 'git add . && git commit -m "x" && git push origin HEAD:main',
    'git push | tail -3', 'git push --force-with-lease', 'git push origin :', 'git push origin HEAD:main', 'cat <<EOF > a\nx\nEOF\ngit push',
  ]) {
    expect(reactionForToolResult('Bash', command, ok)).toBe('pushed')
  }
  expect(reactionForToolResult('PowerShell', 'git push', ok)).toBe('pushed')
  expect(reactionForToolResult('Bash', 'git push', { result: { stdout: ' * [new branch]      master -> master', exitCode: 0 } })).toBe('pushed')
  expect(reactionForToolResult('Bash', 'git push', { text: '   20c4518..4f203c6  HEAD -> main' })).toBe('pushed')

  for (const command of [
    'git push --dry-run', 'git push -n', 'git push --delete origin x', 'git push -d origin x', 'git push -fn', 'git push --help', 'git push -h', 'git push origin :old', 'git push origin +:old', 'git push origin :old', 'git push origin +:old',
    'git commit -m "git push later"', 'git stash push', 'git stash push -m x', 'echo git push', 'grep "git push" log', 'git pull', 'git pushx',
    "git commit -m 'x' -m \"$(cat <<'EOF'\nrun git push\nEOF\n)\"", 'cat <<EOF\ngit push\nEOF', "cat <<'EOF' > notes\ngit push\nEOF",
  ]) {
    expect(reactionForToolResult('Bash', command, ok)).toBe(undefined)
  }
  expect(reactionForToolResult('Read', 'git push', ok)).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', ok, 'sub-1')).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { ...ok, deny: 'blocked' })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { result: { stdout: '', stderr: '', exitCode: 0, backgroundTaskId: 'b1' } })).toBe(undefined)
})

test('推送：没推出去的输出不出现 pushed，错误仍是 oops，测试优先', () => {
  const sample = (stderr: string, exitCode = 0) => ({ result: { stdout: '', stderr, exitCode } })
  for (const stderr of [
    'Everything up-to-date\n',
    "error: failed to push some refs to 'github.com:x/y.git'\n",
    " ! [rejected]        main -> main (fetch first)\n",
    ' ! [remote rejected] main -> main (pre-receive hook declined)\n',
    'fatal: The current branch has no upstream branch.\n',
    'remote: x\nfatal: unable to access\n',
  ]) {
    // the exit code is hidden by `|| true` or a pipe, so only the output can tell
    for (const command of ['git push', 'git push || true', 'git push | tail -3']) expect(reactionForToolResult('Bash', command, sample(stderr))).toBe(undefined)
  }
  // the same texts in the stdout and text fields, and the JSON-escaped line break before fatal:
  expect(reactionForToolResult('Bash', 'git push', { result: { stdout: 'Everything up-to-date', exitCode: 0 } })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { text: 'Everything up-to-date' })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { result: 'fatal: no remote' })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { result: { stderr: 'To x\nfatal: bad', exitCode: 0 } })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'git push', { result: { stderr: 'remote: not fatal: ok\n   a..b  HEAD -> main', exitCode: 0 } })).toBe('pushed')
  // rtk prints only this when there is nothing to push, while `git status` text before a real push says "up to date with"
  expect(reactionForToolResult('Bash', 'rtk git push | tail -1', { text: 'ok (up-to-date)' })).toBe(undefined)
  expect(reactionForToolResult('Bash', 'rtk git push | tail -1', { text: 'ok ✓ main' })).toBe('pushed')
  expect(reactionForToolResult('Bash', 'git push', { result: { stdout: 'Your branch is up to date with origin/main\n   a..b  HEAD -> main', exitCode: 0 } })).toBe('pushed')
  // a failing exit code is an oops, a test command stays a test
  expect(reactionForToolResult('Bash', 'git push', sample('error: failed to push some refs', 1))).toBe('oops')
  expect(reactionForToolResult('Bash', 'git push', { result: {}, isError: true })).toBe('oops')
  expect(reactionForToolResult('Bash', 'git push && npm test', { result: { stdout: '4 passed', exitCode: 0 } })).toBe('test-pass')
})

test('合并：只在 gh pr merge 真的合并之后出现 merged，并且压过 pushed', () => {
  const none = { result: { stdout: '', stderr: '', exitCode: 0 } }
  for (const command of [
    'gh pr merge', 'gh pr merge 12 --squash -R o/r', 'gh -R o/r pr merge 12', 'gh --repo o/r pr merge 12', 'gh --repo=o/r pr merge', 'gh pr merge 12 -d', 'gh pr merge --delete-branch --admin',
    'gh pr merge 5 --auto=false', 'gh pr merge 5 --auto=false --squash', 'rtk gh pr merge 5', 'GH_TOKEN=x gh pr merge 5', 'git push && gh pr merge 5',
    'gh pr merge 5 --subject "enable --auto"', "gh pr merge 5 --body 'auto-merge later'", 'gh pr merge 5 --body "$(cat <<\'EOF\'\n--auto\nEOF\n)"', 'gh pr merge 5 --body "a\nb --auto"', 'gh pr merge 5 | cat',
  ]) {
    expect(reactionForToolResult('Bash', command, none)).toBe('merged')
  }
  expect(reactionForToolResult('PowerShell', 'gh pr merge 5', none)).toBe('merged')
  expect(reactionForToolResult('Bash', 'gh pr merge 5', { text: '' })).toBe('merged')
  // a normal merge may list the branch it deleted
  expect(reactionForToolResult('Bash', 'gh pr merge 5 -d', { result: { stdout: 'Deleted local branch x and switched to branch main\n', exitCode: 0 } })).toBe('merged')
  // one command that merges and pushes is a merge, and neither output rule hides the other
  const both = (stderr: string) => ({ result: { stdout: '', stderr, exitCode: 0 } })
  expect(reactionForToolResult('Bash', 'gh pr merge 5 --squash && git push', both('Everything up-to-date\n'))).toBe('merged')
  expect(reactionForToolResult('Bash', 'git push && gh pr merge 5', both('   a..b  HEAD -> main\n'))).toBe('merged')
  expect(reactionForToolResult('Bash', 'gh pr merge 5 --auto && git push', both('   a..b  HEAD -> main\n'))).toBe('pushed')

  for (const command of [
    'gh pr merge --auto', 'gh pr merge 5 --auto --squash', 'gh pr merge 5 --auto=true', 'gh -R o/r pr merge 5 --auto', 'gh pr merge 5 --disable-auto', 'gh pr merge --help', 'gh pr merge -h',
    'gh pr view 5', 'gh pr mergex', 'gh pr create', 'echo gh pr merge', 'git commit -m "gh pr merge"', 'gh issue merge 5', 'cat <<EOF\ngh pr merge\nEOF',
  ]) {
    expect(reactionForToolResult('Bash', command, none)).toBe(undefined)
  }
  for (const output of [
    '✓ Pull request #5 will be added to the merge queue', 'Pull request is in the Merge Queue', '✓ Pull request enabled for auto-merge', 'X Pull request #5 is not mergeable: the merge commit cannot be cleanly created',
    'GraphQL: Pull request is not mergeable', 'failed to delete local branch x',
  ]) {
    expect(reactionForToolResult('Bash', 'gh pr merge 5', { result: { stdout: output, exitCode: 0 } })).toBe(undefined)
    expect(reactionForToolResult('Bash', 'gh pr merge 5', { text: output })).toBe(undefined)
  }
  // errors stay oops, a background run and other tools show nothing, a subagent and a denied call too
  expect(reactionForToolResult('Bash', 'gh pr merge 5', { result: { stderr: 'GraphQL: x', exitCode: 1 } })).toBe('oops')
  expect(reactionForToolResult('Bash', 'gh pr merge 5', { result: { exitCode: 0, backgroundTaskId: 'b1' } })).toBe(undefined)
  expect(reactionForToolResult('Read', 'gh pr merge 5', none)).toBe(undefined)
  expect(reactionForToolResult('Bash', 'gh pr merge 5', none, 'sub-1')).toBe(undefined)
  expect(reactionForToolResult('Bash', 'gh pr merge 5', { ...none, deny: 'blocked' })).toBe(undefined)
  // a test command still wins
  expect(reactionForToolResult('Bash', 'npm test && gh pr merge 5', { result: { stdout: '4 passed', exitCode: 0 } })).toBe('test-pass')
})

test('普通工具错误会触发失误反应，但拒绝调用不会', () => {
  expect(reactionForToolResult('Read', '', { result: 'read failed', isError: true })).toBe('oops')
  expect(reactionForToolResult('Bash', '', { result: { exitCode: 2 } })).toBe('oops')
  expect(reactionForToolResult('Bash', '', { deny: 'blocked', isError: true })).toBe(undefined)
})

test('探测命令：无匹配和文件差异的退出码一不显示失误，真正错误仍显示', () => {
  for (const command of ['grep needle file', 'rg needle file', 'egrep needle file', 'fgrep needle file', 'git diff --quiet', 'test -e missing', '[ -e missing ]', 'cmp a b', 'diff a b']) {
    expect(reactionForToolResult('Bash', command, { result: { exitCode: 1 } })).toBe(undefined)
  }
  expect(reactionForToolResult('Bash', 'rg needle file', { result: { exitCode: 2 } })).toBe('oops')
  expect(reactionForToolResult('Bash', 'npm test', { result: { exitCode: 1 } })).toBe('test-fail')
})

test('子代理工具错误：不触发主 Clawd 的失误反应', () => {
  expect(reactionForToolResult('Read', '', { isError: true }, 'sub-agent-1')).toBe(undefined)
  expect(reactionForToolResult('Read', '', { isError: true })).toBe('oops')
})

test('烦躁识别：保留强烈表达与中文，忽略普通语气、标点、技术词和代码', () => {
  for (const text of ['WTF still broken', 'FFS, still not working', "this doesn't work", '为什么又坏了', '还是不行', '搞什么', '气死', 'THIS IS STILL BROKEN AGAIN', 'THIS IS BROKEN AGAIN', '!!!', '???', 'wtf ?!']) {
    expect(isFrustrated(text)).toBe(true)
  }

  for (const text of [
    'as I said earlier, add a test',
    'nope, use B',
    'come on in',
    'is this seriously supported?',
    'a ?? b',
    '!!x',
    '!!',
    '??',
    '?!',
    '!?',
    'GET POST DELETE endpoints',
    'SELECT FROM WHERE',
    'HTTP JSON HTML',
    'TODO NOTE README API URL SQL CSS HTML',
    'WHY BROKEN',
    'NO WAY THIS',
    'Please update the button color',
    'example: ```wtf still broken```',
    'example: `still not working`',
  ]) {
    expect(isFrustrated(text)).toBe(false)
  }
})

test('烦躁来源：只把本人输入框提交的强烈提示计入次数', () => {
  expect(isFrustratedPrompt('为什么又坏了', 'composer')).toBe(true)
  expect(isFrustratedPrompt('为什么又坏了', 'plugin')).toBe(false)
  expect(isFrustratedPrompt('还是不行', 'bridge')).toBe(false)
})

test('烦躁次数：二十分钟内第三次触发并清空，过期时间不累计', () => {
  let times: number[] = []
  let result = updateTantrumWindow(times, 0, true)
  times = result.timestamps
  expect(result.trigger).toBe(false)
  result = updateTantrumWindow(times, 10 * 60_000, true)
  times = result.timestamps
  expect(result.trigger).toBe(false)
  result = updateTantrumWindow(times, 19 * 60_000, true)
  expect(result.trigger).toBe(true)
  expect(result.timestamps).toEqual([])

  const expired = updateTantrumWindow([0], 20 * 60_000 + 1, true)
  expect(expired.trigger).toBe(false)
  expect(expired.timestamps).toEqual([20 * 60_000 + 1])
})

test('isReviewSkill: review skills yes, asking for or receiving a review no', () => {
  for (const name of ['code-review:code-review', 'agent-pr-reviewer', 'golang-reviewer', 'mark-style-rust-review', 'security-review', 'review', 'Code-Review', '/code-review']) expect(isReviewSkill(name)).toBe(true)
  for (const name of ['request-pr-review', 'superpowers:requesting-code-review', 'superpowers:receiving-code-review', 'reviewing-weekly-report', 'preview', 'reviewer', '', 'review:run']) expect(isReviewSkill(name)).toBe(false)
})

test('isReviewCommand: gh pr diff and gh pr review, not help and not quoted text', () => {
  for (const command of ['gh pr diff 12', 'gh pr review 12 --approve -b "ok"', 'gh -R a/b pr diff 3', 'gh --repo a/b pr review 3', 'cd x && gh pr diff | head', 'rtk gh pr diff', 'GH_TOKEN=x gh pr diff'])
    expect(isReviewCommand(command)).toBe(true)
  for (const command of ['gh pr diff --help', 'gh pr review -h', 'gh pr view 12', 'gh pr merge 3', 'git commit -m "gh pr diff"', 'echo gh pr diff', 'cat <<EOF\ngh pr diff\nEOF'])
    expect(isReviewCommand(command)).toBe(false)
})
