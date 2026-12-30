// 更新日志：最新的放最前面。每次发布改动，在这里加一条（中英各一份），只作版本记录，插件不再弹出提示。
// version 要和 plugin.json 的 version 一致；每次发布两处一起改，否则用户收不到更新。
import type { Lang } from './i18n'

export type Release = { version: string; notes: Record<Lang, string[]> }

export const CHANGELOG: Release[] = [
  {
    version: '2.19.1',
    notes: {
      zh: ['浅色模式下，过期的缓存倒计时（「已过期」）统一为一种灰色：不管是画的时候就已过期，还是在屏幕上走到点'],
      en: ['In light mode the expired cache countdown ("cold") now has one grey look, whether it was already expired when drawn or ran out on screen'],
    },
  },
  {
    version: '2.19.0',
    notes: {
      zh: [
        '弧的颜色现在都表示离上限有多近：上下文弧和额度弧一样平滑变色；设了自动压缩时按离压缩阈值的距离算，最多到橙色、不脉动，没到阈值时填充停在缺口前',
        '预计用完时间只有临近时（5 小时额度 1 小时内，每周类 24 小时内）才用琥珀色，否则是灰色；缓存倒计时改为灰色，剩 5 分钟内仍是琥珀色',
        '标签和自己的弧或数值固定相距 8px；深色模式下标签和费用金额更亮一些',
      ],
      en: [
        'Arc colour now always means how close a reading is to its ceiling: Context shifts smoothly like the limit arcs; with auto-compact on it is measured against the compaction mark, stops at orange without pulsing, and its fill stays short of the notch until the mark is reached',
        'The run-out time is amber only when it is close (within 1 hour for the 5-hour limit, 24 hours for the weekly ones), grey otherwise; the cache countdown is now grey, still amber in the last 5 minutes',
        'Each label sits 8px from its own arc or value; labels and the Cost amount are a little brighter in dark mode',
      ],
    },
  },
  {
    version: '2.18.1',
    notes: {
      zh: ['5 小时重置时间的字重改为和上方的预计用完时间一致'],
      en: ['The 5-hour reset time is now the same weight as the run-out time above it'],
    },
  },
  {
    version: '2.18.0',
    notes: {
      zh: ['5 小时的弧旁用灰色显示重置时间（如 ↻15:10），到点后消失；窗口变窄时最先收掉它', '最后一次读数在 80% 或以上的 5 小时窗口重置时，会通知一次（Linux 用 notify-send，其他系统用弹出提示）；需要至少开着一个会话'],
      en: ['The 5-hour arc now shows when its limit resets (for example ↻15:10) in muted grey until that time passes; in narrow windows it is the first thing to go', 'When a 5-hour window last read at 80% or more resets, you get one notification (notify-send on Linux, a toast elsewhere); at least one session must be open'],
    },
  },
  {
    version: '2.17.2',
    notes: {
      zh: ['杂耍时 Clawd 的身子高了 2 像素，看着不那么扁'],
      en: ['While juggling, Clawd’s body is 2 px taller so he looks less flat'],
    },
  },
  {
    version: '2.17.1',
    notes: {
      zh: ['在旧版 Claude Code 上，2027 和 2030 年的春节装扮现在也按公布的日期出现'],
      en: ['Spring Festival looks now follow the published dates in 2027 and 2030 on older Claude Code versions too'],
    },
  },
  {
    version: '2.17.0',
    notes: {
      zh: ['除雪橇和充电外，各场景里换成 3/4 大小的发呆 Clawd，戴着当下那顶帽子和领结（Lv.3 起）；万圣节的场景里仍不戴帽子', '充电改为细条里发呆的原尺寸 Clawd，用一根短线接着一块更大的电池', '时段、节日和等级帽子现在各个状态都戴着；手里的东西和布景仍只在空闲或睡着时出现', '新帽子：新年是金带礼帽，春节是当年生肖的帽子（共 12 款，每年自动换）；Lv.2–4 的小芽长到头顶上', '滑雪时毛线帽上推着雪镜，夜里换成夜帽、不戴雪镜；冲浪时墨镜和帽子一起戴', '主对话空闲、子代理还在跑时，Clawd 保持干活的样子（两个以上时杂耍），不再在干活和空闲之间来回闪'],
      en: ['Every scene but the sleigh and charging now shows the idle Clawd at three-quarter size, in the hat he is wearing and his bow tie (Lv.3+); at Halloween the scenes stay without a hat', 'Charging now shows the full-size idle Clawd, plugged by a short cable into a bigger battery', 'Season, night, holiday and level hats now stay on in every state; held items and scenery still show only while idle or asleep', 'New hats: a top hat with a gold band for New Year and the year’s zodiac animal for Spring Festival (12 designs, changing by itself each year); the Lv.2–4 sprout now grows on top of his head', 'Snowboarding pushes ski goggles up on the beanie, or at night the nightcap without goggles; surfing wears sunglasses together with his hat', 'While a subagent runs and the main conversation is idle, Clawd keeps working (juggling with two or more) instead of flickering between working and idle'],
    },
  },
  {
    version: '2.16.0',
    notes: {
      zh: ['杂耍、彩虹和 PR 已合并三个场景改用中号的 Clawd 重画：杂耍的三个球在他头顶上方抛接，彩虹在他身后，合并牌子换成一面挥动的旗子，对勾图标右移让出位置；出现的时机、时长和优先级不变', '万圣节干活时，趁 Clawd 走到左端点他，工具图标不再伸出细条左缘'],
      en: ['Juggling, the rainbow and PR merged redrawn with a medium-size Clawd: he juggles the three balls over his head, the rainbow arches behind him, and the merge sign is now a waving flag, with the check icon moved right to make room; when they show, for how long and what they take priority over are unchanged', 'At Halloween, clicking Clawd at the left end while he works no longer pushes the tool icon past the left edge of the strip'],
    },
  },
  {
    version: '2.15.1',
    notes: {
      zh: ['点 Clawd 时他原地转身：放风筝、充电、杂耍等场景不再横着跳开，风筝线和充电线也不会横在身上', '钓鱼和放风筝时悬停只冒左边一颗爱心，右边两颗不再盖住工具图标和风筝线', '干活时 Clawd 走回左端，工具图标不再被细条左缘切掉一截'],
      en: ['Clicking Clawd now turns him on the spot: while juggling, flying the kite, charging and in other scenes he no longer jumps sideways, and the string or cable no longer runs across him', 'While he fishes or flies the kite, hovering shows only the left heart, so the right two no longer cover the tool icon or the string', 'When Clawd walks back to the left end while working, the tool icon is no longer cut off at the edge of the strip'],
    },
  },
  {
    version: '2.15.0',
    notes: {
      zh: ['推送火箭场景重画：中号的 Clawd 按下发射钮，和细条差不多高的火箭升空，对勾图标右移让出位置；出现的时机、时长和优先级不变', '升级蛋糕场景重画：中号的 Clawd 对着放大的蛋糕吹灭三支蜡烛；出现的时机、时长和优先级不变', '红笔场景重画：中号的 Clawd 举着红笔批改旁边的一页代码，工具图标右移让出位置；出现的时机和优先级不变', '风筝场景重画：中号的 Clawd 举着钳子放风筝；出现的时机和优先级不变', '充电场景重画：中号的 Clawd 接着和他差不多高的电池，电量改为三格，一轮 3 秒；睡着时闭眼；出现的时机和优先级不变'],
      en: ['The push rocket redrawn: a medium-size Clawd presses the button and a rocket nearly as tall as the strip takes off, and the check icon moves right to make room; when it shows, for how long and what it takes priority over are unchanged', 'The level-up cake redrawn: a medium-size Clawd blows out three candles on a bigger cake; when it shows, for how long and what it takes priority over are unchanged', 'The red pen redrawn: a medium-size Clawd marks the sheet of code beside him, and the tool icon moves right to make room; when it shows and what it takes priority over are unchanged', 'The kite redrawn: a medium-size Clawd flies it from his raised claw; when it shows and what it takes priority over are unchanged', 'Charging redrawn: a medium-size Clawd is plugged into a battery about as tall as he is, which now fills in three blocks on a 3 second loop, with his eyes closed when asleep; when it shows and what it takes priority over are unchanged'],
    },
  },
  {
    version: '2.14.0',
    notes: {
      zh: ['沙漏换成钓鱼：主对话里的 Bash 或 PowerShell 命令运行满 1 分钟时，中号的 Clawd 开始钓鱼，浮漂点几下，鱼咬钩，他把鱼提起来，直到命令结束；工具图标右移让出位置。出现的时机和优先级不变', '滑雪板场景重画：中号的 Clawd 戴毛线帽和雪镜，身后有松树经过、雪花飘落；出现的时机和优先级不变', '细条里的帽子立到头顶上：戴帽子时 Clawd 的头低一点、帽子盖住头顶，不再像贴在额头上；万圣节巫师帽改为全紫；没戴帽子时不变', '冲浪场景重画：中号的 Clawd 戴墨镜，身后是和他一样高的浪头和经过的棕榈树小岛；出现的时机和优先级不变'],
      en: ['Fishing replaces the hourglass: when a Bash or PowerShell command of the main conversation has run for 1 minute, a medium-size Clawd goes fishing until it ends; the float bobs, a fish bites and he holds it up, and the tool icon moves right to make room. When it shows and what it takes priority over are unchanged', 'Snowboarding redrawn: a medium-size Clawd in a beanie and ski goggles, with a pine tree passing by behind him and snow falling; when it shows and what it takes priority over are unchanged', 'Hats in the strip now stand on top of his head: with one on, Clawd\'s head sits lower and the hat covers it instead of sitting on his forehead; the Halloween witch hat is all purple; without a hat nothing changes', 'Surfing redrawn: a medium-size Clawd in sunglasses, with a wave as tall as he is behind him and a palm island passing by; when it shows and what it takes priority over are unchanged'],
    },
  },
  {
    version: '2.13.1',
    notes: {
      zh: ['去掉皇冠：从 Lv.10 起 Clawd 头上不再戴等级帽子（领结保留），时段、节日和万圣节帽子照常出现'],
      en: ['The crown is gone: from Lv.10 on Clawd wears no level hat (the bow tie stays), and seasonal and Halloween hats still show'],
    },
  },
  {
    version: '2.13.0',
    notes: {
      zh: [
        '新增冰淇淋：夏天（6 月到 8 月、非节日）的 10:00–22:00，Clawd 空闲时手里拿一支两球冰淇淋，一步步化成一滩，再恢复成完整的甜筒，8 秒一轮；在冰块里时他连冰淇淋一起冻住，起火时改捧马克杯，充电时手里什么都不拿；受 `seasonal` 控制',
        '新增冲浪：同样的夏天，不分时段，Claude 干活时半尺寸的 Clawd 踩着冲浪板冲浪；红笔、沙漏和杂耍优先，额度到 90% 以上时不出现；受 `seasonal` 控制',
        '新增蛋糕：主对话的一轮让等级升了一级时，半尺寸的 Clawd 对着双层蛋糕吹灭三支蜡烛，持续 6 秒，取代完成的姿势；全年有效，不受 `seasonal` 控制。中止的一轮、子代理的一轮、测试失败等其他反应还在显示时、以及开着 `seasonal` 的万圣节（紧接着要讨糖）都没有蛋糕；额度到 90% 以上时改为照常撒彩纸',
        '点子来自风花叶的 Clawd 400（CC BY 4.0），像素为本插件重新绘制',
      ],
      en: [
        'New ice cream: on summer days (June to August, no holiday) from 10:00 to 22:00, an idle Clawd holds a two-scoop ice cream that melts in steps into a puddle and then is a whole cone again, an 8 second loop; in the ice block it is frozen in with him, on fire he holds the mug instead, and while charging he holds nothing; `seasonal` controls it',
        'New surfing: on the same summer days, at any hour, a half-size Clawd rides a wave while Claude works; the red pen, hourglass and juggling come first, and it does not show at 90%+ of a limit; `seasonal` controls it',
        'New cake: when a turn of the main conversation raises the level, a half-size Clawd blows out three candles on a two-tier cake for 6 seconds, in place of the done pose; it applies all year and `seasonal` does not control it. No cake for an aborted turn, for a subagent\'s turn, while another reaction such as a failed test still shows, or on Halloween with `seasonal` on, when the trick or treat follows; at 90%+ of a limit the usual confetti shows instead',
        'The ideas come from Clawd 400 by 风花叶 (CC BY 4.0); the pixels are drawn for this plugin',
      ],
    },
  },
  {
    version: '2.12.0',
    notes: {
      zh: [
        '新增「This is fine」：5 小时额度到 98% 以上、Clawd 空闲或睡着时，他安然坐在火焰之间，不冒汗，醒着时捧一个马克杯；缓存过期时他仍在冰块里，火焰在冰块外烧。火焰取代花朵、雪人、风筝等季节效果，帽子保留；Claude 干活时照常冒汗，90% 到 98% 之间没有变化；每周和 Fable 额度不会起火',
        '新增充电：5 小时额度曾到 90% 以上、重置时间已过时，空闲或睡着的半尺寸 Clawd 接上一块正在充满的电池，直到下一次回复带来新读数；它取代冰块，5 小时的弧在此之前仍显示上一次的读数；每周或 Fable 额度到 90% 以上时改为冒汗',
        '新增沙漏：主对话里的 Bash 或 PowerShell 命令运行满 1 分钟时，半尺寸的 Clawd 在沙漏旁等着，直到命令结束；后台命令、子代理的命令和其他工具不算；取代杂耍、雪橇、滑冰和滑雪，但不取代红笔和万圣节的幽灵，额度到 90% 以上时不出现；等你批准权限的命令一直显示「!」，直到结束',
        '修复：5 小时重置时间一过，旧的 5 小时读数不再让 Clawd 冒汗，信息栏也在那一刻自动更新',
        '这三个都全年有效，不受 `seasonal` 控制，万圣节都不出现。充电和沙漏的点子来自风花叶的 Clawd 400（CC BY 4.0），火焰参考「This is fine」梗图',
      ],
      en: [
        'New This is fine: when the 5-hour limit is at 98% or more and Clawd is idle or asleep, he sits calmly between flames, without sweat, holding a mug while awake; with an expired cache he is in the ice block and the flames burn outside it. The flames take the place of seasonal effects such as flowers, the snowman and the kite, and his hat stays; while Claude works he sweats as before, between 90% and 98% nothing changes, and weekly and Fable limits never start a fire',
        'New charging: when the 5-hour limit was at 90% or more and its reset time has passed, a small Clawd, idle or asleep, is plugged into a battery that fills up, until the next reply brings a new reading; it takes the place of the ice block, and the 5-hour gauge keeps showing the last reading until then; with the weekly or Fable limit at 90% or more he sweats instead',
        'New hourglass: when a Bash or PowerShell command of the main conversation has run for 1 minute, a half-size Clawd waits beside an hourglass until it ends; background commands, subagents\' commands and other tools do not count; it takes the place of juggling, the sleigh, skating and snowboarding, but not of the red pen or the Halloween ghost, and does not show at 90%+ of a limit; a command that waited for your permission keeps showing "!" until it ends',
        'Fix: once the 5-hour reset time has passed, the old 5-hour reading no longer makes Clawd sweat, and the strip updates by itself at that moment',
        'All three apply all year, `seasonal` does not control them, and on Halloween none of them shows. The ideas for charging and the hourglass come from Clawd 400 by 风花叶 (CC BY 4.0); the fire follows the "This is fine" meme',
      ],
    },
  },
  {
    version: '2.11.0',
    notes: {
      zh: [
        '新增火箭：主对话里 `git push` 真的推送了内容时，半尺寸的 Clawd 放一支火箭，持续 6 秒；没有可推的、试运行、删除分支和后台推送不算',
        '新增「PR 已合并」：主对话里 `gh pr merge` 成功时，半尺寸的 Clawd 举起紫色合并牌子，持续 6 秒；`--auto` 和加入合并队列不算，在 GitHub 网页上合并看不到',
        '新增红笔：主对话运行 `gh pr diff`、`gh pr review` 或用了代码审阅技能（手打 `/code-review` 也算）起，到这一轮结束，半尺寸的 Clawd 拿红笔批改代码；取代杂耍、雪橇、滑冰和滑雪，但不取代万圣节的幽灵',
        '这三个都全年有效，不受 `seasonal` 控制；额度到 90% 以上时不出现，改画全尺寸、冒汗的 Clawd，推送和合并照常撒彩纸。点子来自风花叶的 Clawd 400（CC BY 4.0），像素为本插件重新绘制',
        '用 `rtk` 运行的测试命令（如 `rtk npm test`）现在能被识别，heredoc 里的文字不再被当成命令',
      ],
      en: [
        'New rocket: when a `git push` in the main conversation really pushed something, a half-size Clawd launches a rocket for 6 seconds; nothing to push, a dry run, deleting a branch and a push in the background do not count',
        'New PR merged: when `gh pr merge` succeeds in the main conversation, a half-size Clawd holds up a purple merge sign for 6 seconds; `--auto` and joining a merge queue do not count, and merges made on the GitHub website are not seen',
        'New red pen: from when the main conversation runs `gh pr diff` or `gh pr review`, or uses a code review skill (also typed, such as `/code-review`), until that turn ends, a half-size Clawd marks a sheet of code with a red pen; it takes the place of juggling, the sleigh, skating and snowboarding, but not of the Halloween ghost',
        'All three apply all year and `seasonal` does not control them; at 90%+ of a limit none appears, the full-size sweating Clawd is drawn, and a push or a merge shows the usual confetti. The ideas come from Clawd 400 by 风花叶 (CC BY 4.0); the pixels are drawn for this plugin',
        'Test commands run through `rtk` (for example `rtk npm test`) are now recognised, and text inside a heredoc is no longer taken for a command',
      ],
    },
  },
  {
    version: '2.10.0',
    notes: {
      zh: [
        '新增灯泡：Claude 干活、没有工具在跑时，出现在平时工具图标的位置；全年有效，不受 `seasonal` 控制',
        '新增杂耍：有两个或以上子代理在跑时，半尺寸的 Clawd 抛三个球；全年有效，不受 `seasonal` 控制，取代雪橇、滑冰和滑雪，但不取代万圣节的幽灵',
        '新增滑雪：冬天（节日除外）Claude 干活时，双日踩滑雪板，单日照旧滑冰；`seasonal: off` 关闭',
        '新增风筝：9 月到 11 月（节日和万圣节除外），空闲的 10:00–16:00 放风筝；`seasonal: off` 关闭',
        '新增彩虹：主对话的测试在上次失败后通过时，用彩虹取代平时的彩带，持续 6 秒；全年有效，不受 `seasonal` 控制',
        '额度达到 90% 时不画这四个半尺寸场景：显示全尺寸、冒汗的 Clawd，冬天的双日他照常滑冰',
      ],
      en: [
        'New lightbulb: while Claude works and no tool is running, it shows where the tool icon normally is; it applies all year and `seasonal` does not control it',
        'New juggling: while Claude works with two or more subagents, a half-size Clawd juggles three balls; it applies all year, `seasonal` does not control it, and it takes the place of the sleigh, skating and snowboarding, but not of the Halloween ghost',
        'New snowboarding: in winter outside the holidays, while Claude works, he rides a snowboard on even days of the month and ice-skates as before on odd days; `seasonal: off` turns it off',
        'New kite: September to November outside holidays and Halloween, he flies a kite when idle from 10:00 to 16:00; `seasonal: off` turns it off',
        'New rainbow: when the main conversation\'s tests pass after they last failed, a rainbow replaces the usual confetti for 6 seconds; it applies all year and `seasonal` does not control it',
        'At 90%+ of a limit none of the four half-size scenes is drawn: full-size Clawd with sweat shows, and on even winter days he skates',
      ],
    },
  },
  {
    version: '2.9.0',
    notes: {
      zh: [
        '提示缓存过期后（订阅约 1 小时，API key 约 5 分钟），Clawd 连同手里的东西被冻进冰块，空闲或睡着时都是；全年有效，不受 `seasonal` 控制',
        '下一轮主对话开始时，冰块在不到一秒内碎开；万圣节讨糖时他不会被冻住',
        '春天（3 月到 5 月，节日除外）有了花：空闲的 10:00–22:00，Clawd 两侧各长出两朵，会摇摆、收成花苞，再重新开放；`seasonal: off` 关闭',
      ],
      en: [
        'Once the prompt cache has expired (1 hour on a subscription, 5 minutes with an API key), Clawd is frozen in ice, idle or asleep, together with what he holds; it applies all year and `seasonal` does not control it',
        'When the next main turn starts, the ice shatters once, in under a second; while trick-or-treating on Halloween he does not freeze',
        'Spring (March to May, not on holidays) has flowers: idle from 10:00 to 22:00, two grow on each side of Clawd, sway, close to a bud and bloom again; `seasonal: off` turns them off',
      ],
    },
  },
  {
    version: '2.8.0',
    notes: {
      zh: [
        '冬天（12 月到 2 月）有了自己的样子；圣诞节、新年和春节照旧，`seasonal: off` 关闭',
        '空闲或睡着时，戴一顶带绒球的针织帽，取代等级帽；22:00–06:00 仍是夜帽',
        '空闲的 10:00–16:00，身边堆着一个雪人，慢慢融化，又被重新堆起来',
        '空闲的 16:00–22:00，Clawd 捧着一杯热可可；06:00–10:00 的咖啡不变',
        'Claude 干活时（任何时段），他戴着等级帽在冰面上来回滑冰；工具图标、子代理角标和 90% 以上的汗滴照常显示',
      ],
      en: [
        'Winter (December to February) has its own looks; Christmas, New Year and Spring Festival keep theirs, and `seasonal: off` turns it off',
        'Idle or asleep, Clawd wears a knitted beanie with a pompom in place of the level hat; from 22:00 to 06:00 it is still the nightcap',
        'Idle from 10:00 to 16:00, a snowman beside him melts and is built up again',
        'Idle from 16:00 to 22:00, he holds a mug of hot cocoa; the 06:00–10:00 coffee is unchanged',
        'While Claude works, at any hour, he ice-skates back and forth in his level hat; the tool icon, subagent badge and the sweat drops at 90%+ still show',
      ],
    },
  },
  {
    version: '2.7.0',
    notes: {
      zh: ['圣诞节（12 月 20–26 日）Clawd 更热闹：空闲时戴着圣诞帽摇铃铛，睡着时留着帽子、不摇铃，铃铛取代早晨的咖啡；每答完一轮约 6 秒内举着礼物；Claude 干活时变成小 Clawd 戴圣诞帽，坐驯鹿雪橇来回跑，工具图标和子代理角标照常显示；任何 5 小时、每周或 Fable 额度达到 90% 时，还是平时冒汗的 Clawd。`seasonal: off` 关闭'],
      en: ['Christmas (Dec 20–26) is livelier: idle Clawd wears his Santa hat and rings a bell (asleep he keeps the hat without the bell; the bell takes the place of the morning coffee); for about 6 seconds after a finished turn he holds up a gift; while Claude works a small Clawd in a Santa hat rides a reindeer sleigh back and forth, with the tool icon and subagent badge still showing, and when any 5-hour, weekly or Fable limit is at 90% or more the usual sweating Clawd shows instead. `seasonal: off` turns it off'],
    },
  },
  {
    version: '2.6.2',
    notes: {
      zh: ['额度告急（5 小时、每周或 Fable 每周达到 90%）时 Clawd 不再左右抖动，改为左右各一滴汗交替往下滴；皱眉不变'],
      en: ['Near a limit (5-hour, weekly or Fable weekly at 90%) Clawd no longer trembles; a sweat drop on each side drips in turn instead. The worried brows are unchanged'],
    },
  },
  {
    version: '2.6.1',
    notes: {
      zh: ['5 小时、每周和 Fable 每周的弧随用量平滑变色：40% 以内是绿色，之后经金色、琥珀色，到约 90% 变橙，97% 变红；80% 起弧内数字跟着变色，95% 起弧仍会脉动', '缓存命中改用中性灰（越高越好），低于 50% 才变琥珀色，高命中率不再像额度在涨满；上下文和缓存命中的数字也随弧变琥珀 / 红色', '上下文弧上的自动压缩位置从一小条线改成一道切穿弧的切口，没到时在底轨上、过了之后在填充上都看得见', '仪表弧和数字更大（数字从约 13px 到 14.5px），窗口较窄时缓存命中因此会早一点收起；浅色模式下弧的底轨更深，弧的空白部分看得见了'],
      en: ['The 5-hour, Weekly and Fable weekly arcs now change colour smoothly with use: green up to 40%, then through gold and amber to orange around 90% and red at 97%; from 80% the number inside takes the same colour, and from 95% the arc still pulses', 'Cache hit is drawn in neutral grey (higher is better) and turns amber only below 50%, so a high hit rate no longer looks like a limit filling up; the Context and Cache hit numbers also turn amber/red with their arcs', 'The auto-compaction mark on the Context arc is now a notch cut through the arc, visible on the track before it is reached and through the fill once past it, instead of a small line', 'The gauge arcs and their numbers are larger (the number goes from about 13px to 14.5px), so in narrow windows Cache hit is hidden a little earlier; in light mode the arc track is darker so the empty part of each arc is visible'],
    },
  },
  {
    version: '2.6.0',
    notes: {
      zh: ['Clawd 和点阵会自己适应缩放：细条回到 30px、按 100% 对齐像素；在 120% 缩放下自动缩到 5/6，仍然每格 3 个屏幕像素。两种缩放下都清晰，不用改设置', '弧旁的小字（缓存倒计时、预计用完时间）从 9px 放大到 10.5px；弧的底轨调亮一档', '窗口变窄时先收起次要的读数（费用、Fable 每周、缓存命中、每周额度），剩下的读数保留标签和弧，不再退成一排分不清的百分比'],
      en: ['Clawd and the dither now adapt to zoom by themselves: the strip is 30px tall again and pixel-exact at 100%, and at 120% zoom they are drawn at 5/6 scale so a cell is still 3 screen pixels. Crisp at both zooms, with nothing to configure', 'The small notes beside the arcs (cache countdown, run-out time) are 10.5px instead of 9px, and the arc track is one step lighter', 'In narrower windows the lower-priority readings (Cost, Fable weekly, Cache hit, Weekly) are hidden first so the rest keep their labels and arcs, instead of collapsing into a row of unlabelled percentages'],
    },
  },
  {
    version: '2.5.0',
    notes: {
      zh: ['新增扫光：把设置里的 `dither` 填成 `sweep`，点阵上会有一道亮带按格子从 Clawd 一侧扫到右端；有子代理在跑时两道、更快。`on` 仍是原来的点阵，默认仍是 `off`', '标签、费用金额和弧旁的小字在细条里上下居中，不再跟着弧内数字的基线偏下', '信息栏加宽 44px：去掉了为早已删除的展开 / 收起按钮预留的位置，右侧空隙变小', '紫色点阵的四边都渐隐（左右各 40px，上下各 3 行点），不再以硬边收尾'],
      en: ['New sweep: set `dither` to `sweep` and a band of light steps across the dither from Clawd\'s side to the right end; two bands, faster, while subagents run. `on` is still the plain dither and the default is still `off`', 'Labels, the cost amount and the small notes beside the arcs are vertically centred in the strip instead of sitting low on the baseline of the number inside the arc', 'The band is 44px wider: the space reserved for the expand / collapse button removed in 2.0.0 is gone, so the gap on the right is smaller', 'The purple dither fades out on all four edges (40px at each end, three rows of dots at the top and bottom) instead of stopping at hard edges'],
    },
  },
  {
    version: '2.4.3',
    notes: {
      zh: ['紫色像素点阵对齐像素网格：每个点在 Desktop 120% 缩放下正好 2×2 个屏幕像素，不再发虚；图案高度改为 25px，最下面一行不再被裁掉', '点阵的闪烁改为在两档亮度之间跳变；左端调亮了一些，读数文字的深色描边从 3px 减到 2px'],
      en: ['The purple pixel dither now sits on the pixel grid: each dot is exactly 2×2 screen pixels at 120% zoom in Desktop instead of a blur, and the pattern is 25px tall so the bottom row is no longer cut', 'The dither twinkle now switches between two brightness levels; its left end is a little brighter and the dark outline around the readings is 2px instead of 3px'],
    },
  },
  {
    version: '2.4.2',
    notes: {
      zh: ['浅色模式：终端图标的提示符看得见了（屏幕改为浅色）；圣诞帽、睡帽、派对帽和巫师帽上的白色和金色不再变深；万圣节的幽灵床单保持白色并加了描边', '点击 Clawd 改为原地转两下身，不再是会被上下沿裁掉的 360° 空翻；万圣节连点三下改为原地蹦两下', '发脾气：蒸汽恢复成头两侧各一团（之前两团叠在左上角），跺脚改为两条腿轮流抬起；压缩时改为压低身子抖动，不再做会让像素不均的压扁', '额度告急时的皱眉画在帽子之上、紧贴眼睛上方，戴帽子时也看得见'],
      en: ['Light mode: the terminal icon\'s prompt is visible again (the screen is now light); the white and gold parts of the Santa hat, nightcap, party hat and witch hat no longer darken; the Halloween ghost sheet stays white, with an outline', 'Clicking Clawd now makes him turn around twice in place instead of a 360° flip that was clipped at the top and bottom of the strip; the Halloween triple click is two small bounces in place', 'Tantrum: the steam is back to one puff on each side of the head (both used to collapse into the top-left corner) and the stomp lifts the legs in turn; while compacting Clawd is pressed down and shudders instead of a squash that left uneven pixels', 'The worried brows near a limit are drawn over the hat, right above the eyes, so they show with a hat on'],
    },
  },
  {
    version: '2.4.1',
    notes: {
      zh: ['放松模式下墨镜不再往上推（细条里会和帽子叠在一起、被上沿裁掉），改为摘下几秒露出眼睛再戴回；Claude 干活时摘下', '呼吸改为身体下沉 1 个像素再回来，不再整体缩放，腿和领结的像素不再被挤得粗细不均', '各种跳（空闲小跳、数据变化、完成、等你回应、测试通过、悬停）不再往上跳出细条被裁掉，改为原地「下蹲 → 脚离地 → 落地」；悬停的爱心挪到身体两侧，现在看得见了', '工具图标每个像素对齐屏幕像素，不再有缝；Clawd 往回走时图标不再镜像，转身也不再横跳、不会压到子代理徽章'],
      en: ['In chill mode the sunglasses no longer slide up (in the strip they collided with the hat and were clipped at the top); they come off for a few seconds to show the eyes, and stay off while Claude works', 'Breathing is now a one-pixel bob of the body instead of scaling the whole sprite, so the legs and bow tie no longer get uneven pixels', 'Hops (idle, data change, done, needs you, tests pass, hover) no longer jump out of the strip and get clipped: Clawd crouches, lifts his feet and lands in place. The hover hearts moved beside the body, where they are visible', 'Tool icon pixels line up with screen pixels, with no gaps; the icon is no longer mirrored when Clawd walks back, and he turns in place instead of jumping sideways onto the subagent badge'],
    },
  },
  {
    version: '2.4.0',
    notes: {
      zh: ['仪表弧和弧内数字放大约 20%（弧半径 13.5→16，线宽 3.5→4.2，数字 11→13.2px），标签大小不变', 'Clawd 动起来也保持清晰：呼吸、小跳、小跑、眨眼等动画改为每帧重画，不再被浏览器合成缩放而发虚；额度告急时的发抖改为 1 个像素的幅度'],
      en: ['The gauge arcs and the numbers inside them are about 20% larger (arc radius 13.5→16, stroke 3.5→4.2, numbers 11→13.2px); labels keep their size', 'Clawd stays crisp while moving: breathing, hopping, pacing, blinking and the other animations now repaint every frame instead of being scaled by the compositor, which blurred the pixels; the tremble near a limit is now one pixel wide'],
    },
  },
  {
    version: '2.3.0',
    notes: {
      zh: ['信息栏细条的高度从 30px 改为 25px：Clawd 相应变小，仪表弧和文字大小不变；在 Desktop 120% 缩放下，Clawd 的像素细节正好对齐屏幕像素'],
      en: ['The strip is now 25px tall instead of 30px: Clawd is smaller to match, while the gauges and text keep their size; at 120% zoom in Desktop, Clawd\'s pixel detail lines up exactly with screen pixels'],
    },
  },
  {
    version: '2.2.0',
    notes: {
      zh: ['Clawd 画得更精细：身体、钳子、腿、眼睛和领结加了像素级细节（削角、分级明暗、眼睛高光），细条里的帽子、墨镜和表情按同一网格重画；像素边缘不再做抗锯齿，呼吸和跳动时不发虚', '信息栏细条的高度从 40px 改回 30px，仪表弧、数字和 Clawd 回到 2.0 的大小'],
      en: ['Clawd is drawn in finer detail: the body, claws, legs, eyes and bow tie gain pixel-level detail (chipped corners, stepped shading, eye highlights), and the strip hats, sunglasses and faces are redrawn on the same grid; pixel edges are no longer anti-aliased, so Clawd stays crisp while breathing and hopping', 'The strip is 30px tall again instead of 40px; the gauges, numbers and Clawd return to their 2.0 size'],
    },
  },
  {
    version: '2.1.0',
    notes: {
      zh: ['信息栏细条从 30px 加高到 40px：仪表弧、数字和 Clawd 都更大，更贴合桌面端的信息栏容器'],
      en: ['The strip is now 40px tall instead of 30px: the gauges, numbers and Clawd are larger and fill the desktop band container better'],
    },
  },
  {
    version: '2.0.1',
    notes: {
      zh: ['细条里，等级帽子（小芽、帽子、皇冠）和万圣节巫师帽现在完整显示，不再被顶端裁掉', '春节、端午、中秋的手持小物件更大更好认（灯笼、粽子、月饼），春节帽改为传统的黑色小帽'],
      en: ['In the strip, the level hats (sprout, cap, crown) and the Halloween witch hat are now fully visible instead of clipped at the top', 'The Spring Festival, Dragon Boat and Mid-Autumn hand items are larger and easier to recognise (lantern, zongzi, mooncake), and the Spring Festival cap is now a traditional black skullcap'],
    },
  },
  {
    version: '2.0.0',
    notes: {
      zh: [
        '不兼容改动：去掉展开的信息栏和 `/clawd` 命令（以及 ▲/▼ 按钮）；信息栏固定为 30px 的细条，所有读数都在细条里，详情在悬停提示中',
        '额度可能在重置前用完时，预计用完的时间（如 ~14:30）直接用琥珀色显示在弧旁边',
        '细条里的费用金额改用柔和的灰色显示',
        '`/clawd-dither` 命令改成插件设置里的「紫色像素点阵」（dither）选项，对新会话生效；点阵现在默认关闭，填 on 才开启，之前用该命令的选择不会保留',
        '新增春节（除夕至正月初七：红帽加灯笼）、端午（农历五月初四至初六：粽子）和中秋（农历八月十四至十六：月饼）装扮，受 `seasonal` 设置控制，当天会替换早晨咖啡',
      ],
      en: [
        'Breaking: the expanded band, the `/clawd` command and the ▲/▼ button are removed; the band is now always the 30px strip, with every reading in the strip and details in hover tooltips',
        'When a limit is on pace to run out before reset, the expected run-out time (for example ~14:30) now shows in amber next to its arc',
        'The cost amount in the strip is now shown in muted grey',
        'The `/clawd-dither` command is now the Dither option in the plugin settings and applies to new sessions; the dither is now off by default (set it to on to enable), and a previous `/clawd-dither` choice is not carried over',
        'New Spring Festival (lunar New Year Eve to 1/7: red cap and lantern), Dragon Boat (lunar 5/4–5/6: zongzi) and Mid-Autumn (lunar 8/14–8/16: mooncake) looks, controlled by the `seasonal` setting; the item replaces the morning coffee on those days',
      ],
    },
  },
  {
    version: '1.22.1',
    notes: {
      zh: ['收起的细条里，仪表弧画得更大更粗，更醒目'],
      en: ["In the collapsed strip, the gauge arcs are now larger and thicker so they stand out more"],
    },
  },
  {
    version: '1.22.0',
    notes: {
      zh: ['收起的细条里，进度条换成底部开口的小仪表弧，读数放在开口里；上下文的弧上还会标出自动压缩的位置'],
      en: ["In the collapsed strip, progress bars are now small gauge arcs open at the bottom with the reading in the opening; Context's arc also marks the auto-compact threshold"],
    },
  },
  {
    version: '1.21.0',
    notes: {
      zh: ['终端不再在提示词上方画信息栏，上下文、5 小时、每周（和 Fable）读数与本会话费用改成显示在页脚状态行；桌面端不变'],
      en: ['The terminal no longer draws the band above the prompt; context, 5-hour, weekly (and Fable) readings and session cost now appear in the footer status line instead. Desktop is unchanged'],
    },
  },
  {
    version: '1.20.1',
    notes: {
      zh: ['/clear、/resume、/branch 之后，信息栏在下一次提交提示词时重新读回数据，组织的 managed settings 跳过 `classic.SessionStart` 时也一样'],
      en: ["After /clear, /resume or /branch the band now reloads at the next prompt, even where an organization's managed settings skip `classic.SessionStart`"],
    },
  },
  {
    version: '1.20.0',
    notes: {
      zh: ['/clawd-card 支持 Linux：用 Chrome、Chromium 或 Edge 导出，有 wl-copy 或 xclip 时放进剪贴板，旧图移进回收站'],
      en: ['/clawd-card now works on Linux: exports with Chrome, Chromium or Edge, copies to the clipboard when wl-copy or xclip is available, and older cards go to the Trash'],
    },
  },
  {
    version: '1.19.3',
    notes: {
      zh: ['每轮答完不再重读所有会话的近 7 天账本：别的会话的用量最多每 5 分钟重读一次，本会话照常即时计入'],
      en: ["Each reply no longer re-reads every session's 7-day tally: other sessions' counts are re-read at most every 5 minutes; this session's still count right away"],
    },
  },
  {
    version: '1.19.2',
    notes: {
      zh: ['在 plugin.json 里声明插件访问的主机 api.anthropic.com（用于读取 Fable 每周额度，无功能变化）'],
      en: ['Declared in plugin.json the host the plugin reaches, api.anthropic.com (for the Fable weekly reading; no behavior change)'],
    },
  },
  {
    version: '1.19.1',
    notes: {
      zh: ['修复：运行 /clear、/resume 或 /branch 后，信息栏不再退回默认状态（收起、英文、Clawd 变回 Lv.1、读数为空）；展开状态、点阵、语言、等级和额度读数会立即重新读回'],
      en: ['Fix: after /clear, /resume or /branch the band no longer falls back to its defaults (collapsed, English, Clawd at Lv.1, empty readings); the expanded state, dither, language, level and limit readings are loaded again right away'],
    },
  },
  {
    version: '1.19.0',
    notes: {
      zh: ['适配 Claude Ultra 套餐：已验证的 Ultra 账号没有 5 小时额度，信息栏、收起细条和终端不再显示空的「5 小时」读数，其余几项自动排开；窄窗口下改为保留上下文与每周额度。Max 和 Pro 不变'],
      en: ['Claude Ultra: verified Ultra accounts have no 5-hour limit, so the band, collapsed strip and terminal no longer show an empty 5-hour reading and the rest spread out; in narrow windows Context and Weekly stay instead. Max and Pro are unchanged'],
    },
  },
  {
    version: '1.18.1',
    notes: {
      zh: ['更新插件作者信息为 Kody.S（无功能变化）'],
      en: ['Updated the plugin author metadata to Kody.S (no behavior change)'],
    },
  },
  {
    version: '1.18.0',
    notes: {
      zh: ['修复：极窄窗口下，展开信息栏和收起细条会按优先级隐藏较低优先级的读数（费用、Fable 每周、缓存命中、每周）；上下文和 5 小时读数始终保留。悬停 Clawd 可查看被隐藏的读数；▲/▼ 按钮也不再换到第二行'],
      en: ['Fix: in very narrow windows, the expanded band and collapsed strip now hide lower-priority readings (Cost, Fable weekly, Cache hit, then Weekly); Context and 5-hour always stay. Hover Clawd to see hidden readings, and the ▲/▼ button no longer wraps to a second row'],
    },
  },
  {
    version: '1.17.1',
    notes: {
      zh: ['修复：展开/收起和 `/clawd-dither` 的选择现在保存在插件存储中并由所有会话共享；新会话会沿用设置，已打开的会话会在下一轮后更新'],
      en: ['Fix: the expanded/collapsed and `/clawd-dither` choices are now saved in the plugin store and shared across sessions; new sessions start with those settings, and open sessions follow after their next turn'],
    },
  },
  {
    version: '1.17.0',
    notes: {
      zh: ['新增：运行 `/clawd-dither on|off` 控制 Claude 工作时显示的紫色像素点阵；不带参数可切换，选择会跨会话保留（仅深色模式显示）'],
      en: ['Added `/clawd-dither on|off` to control the purple pixel dither shown while Claude works; run it without an argument to toggle, and the choice persists across sessions (shown only in dark mode)'],
    },
  },
  {
    version: '1.16.2',
    notes: {
      zh: ['修复：适配较新的 Claude Desktop 版本，信息栏略微收窄并留出 40px 边距，展开/收起按钮保持在同一行'],
      en: ['Fix: on newer Claude Desktop builds, the band is slightly narrower with a 40px margin so the expand/collapse button stays on the same row'],
    },
  },
  {
    version: '1.16.1',
    notes: {
      zh: ['修复：「×N」子代理徽章位置调整：收起时移到工具图标下方，Clawd 行走时不再与他或图标重叠；展开时徽章略微缩小并右移'],
      en: ['Fix: reposition the "×N" subagent badge; in the collapsed strip it sits below the tool icon without overlapping Clawd or the icon as he walks, and in the expanded band it is slightly smaller and further right'],
    },
  },
  {
    version: '1.16.0',
    notes: {
      zh: ['子代理运行时，展开的信息栏和收起细条中的 Clawd 旁都会显示紫色「×N」徽章；悬停可查看各子代理的类型和简述，超过 99 显示「99+」，无人运行时隐藏（仅桌面信息栏）'],
      en: ['While subagents run, a purple "×N" badge appears beside Clawd in both the expanded band and collapsed strip; hover Clawd to see each subagent’s type and short description, with "99+" above 99 and no badge when none are running (desktop band only)'],
    },
  },
  {
    version: '1.15.2',
    notes: {
      zh: ['修复：窗口较窄时，圆形 $ 费用徽章中的金额现在居中对齐；字号略微增大，$ 与金额也会垂直居中排列'],
      en: ['Fix: in narrow windows, the session cost is now centred under the $ in its round badge; the amount is slightly larger, and the $ and amount sit vertically centred together'],
    },
  },
  {
    version: '1.15.1',
    notes: {
      zh: ['修复：用量数字变化时信息栏不再自动展开；点击 ▲ 或运行 /clawd 展开，点击 ▼ 或再次运行 /clawd 收起，并保留上次的展开选择'],
      en: ['Fix: the band no longer expands when usage numbers change; click ▲ or run /clawd to expand, then click ▼ or run /clawd again to collapse, with your previous expanded choice carried over'],
    },
  },
  {
    version: '1.15.0',
    notes: {
      zh: ['减少闪烁：Claude 快速切换步骤时合并姿势变化，每个姿势至少停留约 0.6 秒；Clawd 与圆环分开绘制，姿势变化不再重启圆环动画；工具图标始终预留位置，圆环不会随图标出现而移动；悬停圆环时 Clawd 不再转头看它'],
      en: ['Less flicker: when Claude switches steps quickly, pose changes are merged so each pose stays for about 0.6 seconds; Clawd and the rings are drawn separately, so pose changes no longer restart ring animations; space for the tool icon is always reserved so the rings stay put; hovering a ring no longer makes Clawd glance at it'],
    },
  },
  {
    version: '1.14.0',
    notes: {
      zh: ['上下文环标出自动压缩位置，悬停可看剩余 tokens；5 小时、每周和 Fable 每周环会在额度可能先于重置用完时提示时间（窗口前 10% 不显示）'],
      en: ['The context ring marks where auto-compaction kicks in; hover to see tokens left. Hover the 5-hour, weekly and Fable weekly rings to see when a limit may run out before reset (hidden in the first 10% of a window)'],
    },
  },
  {
    version: '1.13.4',
    notes: {
      zh: ['修复：用量刷新出错不再影响插件；启动步骤各自独立，单步失败时信息栏和命令仍可正常显示'],
      en: ['Fix: usage refresh errors no longer affect the plugin; startup steps run independently, so one failure won’t leave the band blank or commands missing'],
    },
  },
  {
    version: '1.13.3',
    notes: {
      zh: ['修复：许可工具完成或被拒绝后及时清除感叹号；万圣节战报卡补齐配色；放松模式下睡眠和完成姿势不再眨眼；烦躁识别过滤代码和常见技术词；启动时不再等待系统语言检测'],
      en: ['Fixes: clear permission marks when a tool finishes or is denied; color Halloween report cards; keep chill sleep/done eyes still; filter code and common tech terms from tantrum detection; detect system language without blocking startup'],
    },
  },
  {
    version: '1.13.2',
    notes: {
      zh: ['修复：子代理连续调用工具时信息栏会闪烁；同一图标不再重复重画，工具结束后稍等再恢复'],
      en: ['Fix: the band flickered while subagents ran tools; the same icon no longer redraws, and the pose restores after a short delay'],
    },
  },
  {
    version: '1.13.1',
    notes: {
      zh: ['修复：Claude 干活时费用徽章里的 $ 被文字描边糊住'],
      en: ['Fix: the $ in the cost badge was smeared by the text outline while Claude works'],
    },
  },
  {
    version: '1.13.0',
    notes: {
      zh: ['新增本会话费用读数：与 /cost 显示的 API 等价费用一致；订阅用户看到的是估算，不是账单。'],
      en: ['Added session cost from the API-equivalent total shown by /cost; subscription amounts are estimates, not bills.'],
    },
  },
  {
    version: '1.12.2',
    notes: {
      zh: ['更流畅：每轮对话的重画从约 11 次减到约 8 次，动画不再被反复打断；信息栏图形体积减小约 30%，外观不变'],
      en: ['Smoother: about 8 band redraws per turn instead of 11, so animations restart less; the band SVG is about 30% smaller with no visible change'],
    },
  },
  {
    version: '1.12.1',
    notes: {
      zh: ['修复：Clawd 不再卡在“等你”或停不下来不睡觉；插件出错也不会挡住消息、权限和工具；浅色模式下的小图标看得清；测试、报错和烦躁反应少了误报'],
      en: ["Fixes: Clawd no longer gets stuck on needs-you or stays awake forever; plugin errors never block prompts, permissions or tools; small icons are visible in light mode; fewer false test, error and tantrum reactions"],
    },
  },
  {
    version: '1.12.0',
    notes: {
      zh: [
        'Claude 干活时 Clawd 会显示对应的工具像素图标；需要你、完成、睡眠和上下文压缩都有专属姿势',
        '测试通过会欢呼，测试失败或工具报错会显示失误表情；20 分钟内第三次烦躁提示会跺脚，可在 /config 把 tantrums 设为 off 关闭',
        '新增时段、季节与节日装扮：早晨咖啡、夜帽、季节天气、圣诞帽和新年派对帽',
        '不再弹出任何提示：更新说明、升级和成就都只记在 Clawd 悬停提示和战报卡里',
      ],
      en: [
        'Clawd now shows per-tool pixel icons while Claude works, with distinct looks for needs-you, done, sleep and compaction',
        'He celebrates passing tests and reacts to failed tests or tool errors; the third frustrated prompt in 20 minutes triggers a tantrum (turn it off with tantrums = off in /config)',
        'New time-of-day, seasonal and holiday looks: morning coffee, a nightcap, seasonal weather, a Santa hat and a New Year party hat',
        'No more pop-ups: release notes, level-ups and achievements now live only in the Clawd tooltip and the report card',
      ],
    },
  },
  {
    version: '1.11.0',
    notes: {
      zh: ['信息栏放大：圆环更大更粗，标签和百分比字号加大，Clawd 也长大了；收起的细条进度条加粗'],
      en: ['Bigger band: larger, thicker rings, bigger labels and percentages, a bigger Clawd, and thicker bars on the slim strip'],
    },
  },
  {
    version: '1.10.0',
    notes: {
      zh: ['Fable 模型每周额度：有 Fable 用量读数时，信息栏多显示一个每周额度圆环和重置时间', 'Claude 干活时，信息栏背后铺一层闪烁的紫色像素点阵（仅深色模式）'],
      en: ['Fable weekly limit: when usage is available, the band adds a ring with its reset time', 'While Claude works, a twinkling purple pixel dither fills the band (dark mode only)'],
    },
  },
  {
    version: '1.9.0',
    notes: {
      zh: ['近 7 天用了多少 tokens：信息栏展开时，鼠标放到 Clawd 身上就能看到（所有会话合计，含子代理）；/clawd-card 战报卡也多了这一行。从这个版本装上起开始记，不满 7 天时会写明从哪天开始'],
      en: ['Tokens used in the last 7 days: hover Clawd while the band is expanded (all sessions together, subagents included); the /clawd-card report shows it too. Counting starts with this version, and until a full week has passed it says since when'],
    },
  },
  {
    version: '1.8.0',
    notes: {
      zh: ['缓存倒计时：缓存命中旁边显示缓存还热多久（订阅约 1 小时、API 密钥 5 分钟，每次回复重新计时），剩 5 分钟变色，过期显示「已过期」——赶在过期前回复更省额度'],
      en: ['Cache countdown next to Cache hit: how long the cache stays warm (about 1 hour on a subscription, 5 minutes on an API key; every reply restarts it). It turns amber in the last 5 minutes and says "cold" once expired, so you can reply before it does'],
    },
  },
  {
    version: '1.7.0',
    notes: {
      zh: [
        '🎃 万圣节（10 月 25 日到 11 月 1 日）：Clawd 戴巫师帽、拎南瓜桶；Claude 干活时变幽灵，飘的是糖果',
        '每答完一轮 Clawd 会讨糖：点他一下给糖，连点三下跳起来；12 秒不理他会生气（/config 里 seasonal 选 off 可关）',
      ],
      en: [
        '🎃 Halloween (Oct 25 to Nov 1): Clawd wears a witch hat and carries a pumpkin pail; while Claude works he turns into a ghost and candy floats up',
        'After each turn Clawd asks for candy: click him to give some, click three times and he jumps for joy; ignore him for 12 seconds and he gets grumpy (turn off with seasonal = off in /config)',
      ],
    },
  },
  {
    version: '1.6.0',
    notes: {
      zh: [
        '支持 Windows：跟随 Windows 显示语言；/clawd-card 用系统自带的 Edge（没有就用 Chrome）导出图片，复制到剪贴板、存到「图片\\Clawd Reports」，旧的移进回收站；文字用 Segoe UI / 微软雅黑',
      ],
      en: [
        'Windows support: follows the Windows display language; /clawd-card exports the image with Edge (or Chrome), copies it to the clipboard and saves it to Pictures\\Clawd Reports, older cards go to the Recycle Bin; text uses Segoe UI / Microsoft YaHei',
      ],
    },
  },
  {
    version: '1.5.7',
    notes: {
      zh: ['移除「一键压缩」：桌面 App 里插件暂时不能触发压缩（官方接口限制），压缩请直接输入 /compact'],
      en: ['Removed one-click compact: plugins cannot trigger compaction in the desktop app yet (an engine limit). Use /compact'],
    },
  },
  {
    version: '1.4.6',
    notes: {
      zh: ['战报卡改存到「图片/Clawd Reports」，不再堆在桌面；只留最近 20 张，更早的自动移进废纸篓'],
      en: ['Report cards now go to Pictures/Clawd Reports instead of the Desktop; the latest 20 are kept and older ones move to the Trash'],
    },
  },
  {
    version: '1.4.5',
    notes: {
      zh: ['窗口变窄时信息栏跟着收：先去掉副标题，再把标题缩小放到圆环下面，最窄只留圆环；▼ 按钮始终在右边，不再掉到下一行'],
      en: ['Narrow windows: the band now adapts (drops subtitles, then tucks labels under the rings, then rings only) and the ▼ button stays on the right instead of wrapping'],
    },
  },
  {
    version: '1.4.4',
    notes: {
      zh: ['修复：鼠标放到圆环上换出的详情文字会压到分隔线、或被右边裁掉'],
      en: ['Fix: the details shown when hovering a meter could run into the divider or get cut off on the right'],
    },
  },
  {
    version: '1.4.3',
    notes: {
      zh: ['更新内容、升级、成就的提示停留时间加长到 1 分钟（App 允许的上限），鼠标放上去会停住，点一下就关'],
      en: ['Release notes, level-ups and achievements now stay for a full minute (the most the app allows); hover to hold, click to close'],
    },
  },
  {
    version: '1.4.1',
    notes: {
      zh: ['修复：重启 App 后更新提示可能一闪而过没人看到，现在等窗口连上再弹'],
      en: ["Fix: after restarting the app, the what's-new toast could fire before the window was there; it now waits for the window"],
    },
  },
  {
    version: '1.4.0',
    notes: {
      zh: ['Clawd 会成长了：每轮攒经验升级，解锁小芽、领结、棒球帽、皇冠，还有 8 个成就', '新命令 /clawd-card：生成本次会话的战报卡，复制到剪贴板、存到桌面，直接贴到 X'],
      en: ['Clawd grows: earn XP every turn, level up to unlock a sprout, a bow tie, a cap and a crown, plus 8 achievements', 'New /clawd-card: a report card of this session, copied to the clipboard and saved to the Desktop, ready to paste into X'],
    },
  },
  {
    version: '1.3.0',
    notes: {
      zh: ['支持浅色界面：跟着 Claude App 的外观设置走（浅色 / 深色 / 跟随系统），不用另外设置'],
      en: ['Light mode: follows the Claude app appearance (light, dark or match system), nothing to configure'],
    },
  },
  {
    version: '1.2.1',
    notes: {
      zh: ['墨镜不再全程戴着：时不时推到额头上眨眨眼；Claude 干活时把墨镜推到头顶专心敲代码'],
      en: ['Sunglasses come off now and then: Clawd pushes them up to blink, and wears them on his head while Claude works'],
    },
  },
  {
    version: '1.2.0',
    notes: {
      zh: ['新增英文界面：默认跟随系统语言，/config 里可以手动切换', '缓存命中 ≥90% 时 Clawd 戴上墨镜放松（点子来自 @Joshua_WD）'],
      en: ['English UI: follows your system language, switch it in /config', 'Chill mode: cache hit ≥ 90% and Clawd puts on sunglasses (idea by @Joshua_WD)'],
    },
  },
  {
    version: '1.1.0',
    notes: {
      zh: ['新增更新提示：插件更新后，第一次打开会弹出这次改了什么'],
      en: ["What's new: after an update, the first load shows what changed"],
    },
  },
  {
    version: '1.0.0',
    notes: {
      zh: ['四个圆环：上下文、5 小时、每周、缓存命中', '自动折叠成细条，数据刷新时展开 5 秒', '▲▼ 或 /clawd 切换一直展开'],
      en: ['Four meters: context, 5-hour, weekly, cache hit', 'Collapses to a slim strip, expands for 5 s on refresh', '▲▼ or /clawd keeps it expanded'],
    },
  },
]
