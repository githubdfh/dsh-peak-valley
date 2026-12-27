# CORE BIBLE — dsh-peak-valley

> **读我第一。** 接手本插件的 Agent / 人先读这一页；用户向说明在 `README.md`，逐版变更记录在 `CHANGELOG.md`。
> 最后校准：2026-12-27 · 插件 1.2.7 · 已验证 DSH 0.4.0-alpha.2（`std:timer` 注入），声明范围 `^0.4.0-alpha.2`。

## 1. 定位

DSH **Web bundle**：在左侧栏底部（账号头像行上方）放一条「DeepSeek API 计价时段」指示条——
当前是 Peak 还是 Valley、到下次切换的 `HH:MM:SS` 倒计时（`→ Valley 02:41:07`）。
纯本地时钟判定；Host 半每天最多对公开的 holiday-cn 数据做 2 次 GET，只为提示「假期表 YYYY 待补」，不上传任何用户数据。

## 2. 位置与仓库

- 物理：`%DSH_WORKSPACE%\dsh\dsh-peak-valley`
- 旧路径（junction）：`%DSH_WORKSPACE%\其他\dsh-peak-valley`
- 远端：`https://github.com/githubdfh/dsh-peak-valley.git`，分支 `master`，**这是三个项目里唯一有 GitHub 远端的**——
  提交后要 `git push origin master`。
- 本地 git 历史：`08bb54d`（1.2.5 engines 放宽）、`43796f5`（补当年假期）、`9880bb4`（初版）。
- 部署：profile 依赖 `link:%DSH_WORKSPACE%/其他/dsh-peak-valley`（旧路径，经 junction 有效）；bundle 名 `@local/dsh-peak-valley`。

## 3. 文件地图（全部在仓库根）

| 文件 | 作用 |
|---|---|
| `index.js` | **Host 半**（ESM）。`inject = ['timer']`；`apply(ctx)`：`ctx.on('webserver/index-inject', table => table.push({kind:'global', name:'__PEAK_VALLEY_HOLIDAY_STATUS__', value: status}))`；`ctx.effect(() => ctx.interval(check, DAY_MS), …)`；`ctx.logger`；`fetch` 带 `AbortSignal.timeout(20s)` |
| `client.js` | **Client 半**。`window.__ModuleLoader__.load({ id:'@local/dsh-peak-valley', factory(require){ … return { inject:['slots','locale'], apply(ctx){…} } } })`；`const React = require('react')`，`h = React.createElement`（无 JSX）；纯本地时钟 |
| `cordis.patch.yml` | `- insert: - id: peak-valley  name: '@local/dsh-peak-valley'`（必须是 `insert:` 包裹） |
| `package.json` | version / `engines.dsh` / `exports`（`.` → index.js，`./client` → client.js，locale，icon）/ `dsh.bundle.patch` / `dsh.client`（platform web，immediately，inject `@deepseek-ai/dsh-client-ui-sidebar`） |
| `locale/{zh,en}.json`、`icon.svg`、`LICENSE`、`README.md`、`CHANGELOG.md` | 资源与文档 |
| `CHANGELOG.md` | **中文**逐版完整记录（现象/核对/修正/验证）——每次改动必写 |

## 4. 业务规则（改动前务必读）

- **峰时**：北京时间（UTC+8）工作日 09:00–12:00、14:00–18:00，**不含法定节假日**；谷时 = 其余全部（夜间、12:00–14:00、18:00–09:00、周末、节假日）。
- `PEAK_WINDOWS`（分钟数）与 `HOLIDAYS`（`YYYY-MM-DD` 字符串集合）在 `client.js`。
- **HOLIDAYS 只列「放假日」**；调休上班的周末（如 2026-02-14、09-20）**不算峰时**——官方措辞「周一至周五（不含法定节假日）」，周末上班仍走周末规则 = 谷。所以那些日期不列入表。
- **表保持「当年 + 次年」**：当年结束即剔除；次年安排发布后补上。`coversYear()` 判断覆盖；Host 的每日检查对当年和次年查 holiday-cn（`cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/<year>.json`），发现「已发布但表未覆盖」的年份 → 页面在条下加一行提示「假期表 YYYY 待补 · 让 Agent 更新」。**内置表是唯一数据源**，提示只是提示。
- 倒计时：`nextFlip()` 沿「午夜 + 各窗口边界」逐日扫描（`SCAN_DAYS=32`）找下一个状态翻转点；到 0 重新扫描；`visibilitychange` / `pageshow` 重新同步（防节流/bfcache 旧数）。
- 显示条件：只在**展开的侧栏**（`wide` prop）；56px 图标栏没有空间 → 返回 null。
- 样式：组件内 `<style>`，只用 `--dsw-alias-*` 主题变量（`--dsw-alias-label-secondary` 等），不引外部 CSS。

## 5. 不变量（铁律）

1. **每次改动必须升版本 + 写 CHANGELOG**（1.1.0 起强制）。规则：`patch`（1.2.x）= 文案/样式等不影响峰谷判定的调整；`minor`（1.x.0）= 功能/规则/数据源/节假日表等行为变化；不用 major（私有插件，只随本机插件管理安装）。
2. **engines.dsh 必须覆盖当前运行版本**（下界 = 运行版本原样含预发布后缀）；升级 DSH 后若被拒（`incompatible-version`），**先读升级指引 + 对照实际用到的接口确认无破坏，再放宽**——不要无条件改范围。
3. 只用公开扩展面：`sidebar.footer.action` 插槽（props `{wide}`），`ctx.slots.register({name,id,order,locale}, Component)` + `ctx.slots.inject(name, fn)`，`ctx.locale.register(NS, {zh,en})`。**不改官方包**（`dsh-client-ui-sidebar` 等）。
4. 不改 DSH 全局/官方样式；不动 `@deepseek-ai/dsh-client-ui-sidebar` 的其它 slot 使用者。
5. 假期表只能从官方通知（国务院办公厅/中国政府网）核对后录入；不要臆造。表现状：覆盖 2026（33 天）+ 2027（29 天），共 62 条。
6. Host 半的网络行为：仅 GET 公开 holiday-cn 数据（每日最多 2 次/每年每天最多 1 次），失败静默、不影响内置表。

## 6. 兼容性知识（本会话的教训）

- 2026-12-12，DSH `0.2.3-alpha.4 → 0.3.0-alpha.1` 后插件被拒：`engines.dsh ^0.2.3-alpha.2` 的 caret 锁 0.2.x，**不含 0.3.0**。
  当时核对 `docs/upgrade-guide/v0.2.3-alpha.4`（18 项）无一命中，并确认用到的 `ctx.interval`、`webserver/index-inject`、
  `ctx.slots.register`（id/order/locale 选项）、`sidebar.footer.action{wide}` 在 0.3.0-alpha.1 全部保留 → 把范围改成 `^0.3.0-alpha.1`（下界 = 运行版本）。
- 语义：`^0.3.0-alpha.1` 接受 `0.3.0-rc.1`、`0.3.0`、0.3.x；**不接受 0.4.0**。DSH 的 `engines.dsh` 存在时只看它（peer 忽略）。
- 校验参考：`dsh-doc` skill 的 `references/upgrade-guide` 与 `references/dsh-version.md`；每日 10:05「插件兼容检查」会用闸门 + 升级指引自动盯。
- 0.3.0-alpha.1 → 0.3.0-rc.1 的唯一破坏性变更（移除 rewind bundle）与本插件无关。

## 7. 验证（无自动化测试套件，手动清单）

```powershell
node --check index.js          # 语法
node --check client.js
dsh --version                  # 应为已声明范围内的版本
```

- `plugin_manager list_bundles`：`@local/dsh-peak-valley` 无 `error`，`enabled/installed=true`，rows 含 `peak-valley`。
- `plugin_manager list_plugins`：`peak-valley` 行 `fiberPhase: active`。
- 页面（宽侧栏）出现 `Valley → Peak HH:MM:SS` 或 `Peak → Valley …`；主题色点：峰=红（error token）、谷=绿（success token）。
- Host 日志一行 `peak-valley: holiday dataset checked (...)`。
- 或跑 `dsh-suite\scripts\verify-all.ps1`（跨组件，会包含本插件 bundle 状态）。

## 8. 发布 / 变更流程

1. 改 `client.js` / `index.js` → `node --check` → 2. `package.json` 升版本 + `CHANGELOG.md` 新条目（日期、现象、核对、修正、验证）+ README 版本表 → 3. 验证（上节）→
4. `git add -A && git commit -m "fix|feat|docs: …"` → 5. **`git push origin master`** → 6. 在 DSH 里 toggle 插件或刷新页面。

## 9. 坑与陷阱

- `sidebar.footer.action` 是**一行 flex**：当有任何动态 Cordis 插件（`@deepseek-ai/dsh-client-ui-cordis`）存在时，官方 Plugins 行会占满该行，本条的 bar 没有横向空间而不可见；这与本插件无关，属平台行为，别去改别人的行。
- `globalThis.__PEAK_VALLEY_HOLIDAY_STATUS__` 只在页面加载时读一次；Host 侧的提示在下次刷新后才出现。
- `HOLIDAYS` 是 `Set`；漏掉次年或未剔除旧年会让「待补」提示错/漏。
- 曾见过只把范围当作"形式"直接放宽——**不允许**：必须按第 6 节流程确认。
- README 的 "It needs DSH …" 与版本表曾滞后于 `package.json`——已在本圣经落盘时同步（1.2.5）。
- 不要用 PowerShell 5.1 的坑去套本仓库（这里是纯 JS/JSON/Markdown）。

## 10. 文档地图

- `README.md` — 英文用户文档（安装、规则、维护事实、版本表）。
- `CHANGELOG.md` — 中文逐版详细记录（1.0.0 → 1.2.5）；内有「决策记录与已知限制」。
- `CORE-BIBLE.md` — 本文件。

## 11. 历史与来源（来自项目开发会话的补充事实）

事实来源：**开发会话 `<dev-session>`**（2026-11-22 起，1.5MB）＋本会话的兼容性检查
＋ `CHANGELOG.md`。会话日志在 `~\.dsh\sessions\<cwd-encoded>\<session-id>\session.v4.jsonl.zstd`。

**规则纠正（重要教训）**：首轮我（前一个 Agent）曾建议「00:30–08:30 谷时」——那是 **2025 年 2 月的旧错峰方案，已过时**。
正确规则来自官方定价页脚注(2)：北京时间**周一至周五 09:00–12:00、14:00–18:00 峰**，其余全谷（含 12–14 点、夜间、周末、
法定节假日）。**不要凭记忆或旧攻略写时间窗；去核官方定价页。**

**修过的 bug**：1.1.0 之前 `nextFlip()` 只向未来扫 8 天——遇到 2027 春节 9 天长假找不到下一跳、倒计时卡死。
现在按「北京零点 + 两个峰窗边界」候选点精确扫描（`SCAN_DAYS=32` 天覆盖窗口），**不要改回简单的逐日 8 天扫描**。

**`inject: ['timer']`**：Host 半用 `ctx.interval` 必须 `export const inject = ['timer']`，否则重载时报
`cannot get property timer without inject`，插件不 applied。这是 1.2.0 踩过的坑。

**Host 每日检查的校验**：年份自洽、日期是真实日历日（`2027-13-99`、`2027-02-30` 都拒）、该年假期不少于 3 天才算「已发布」。
数据源 `https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/<year>.json`（每次 ~4KB，20 秒超时）。
注入走 `webserver/index-inject` 的 global 行（`__PEAK_VALLEY_HOLIDAY_STATUS__`）而不是新增 HTTP 路由——不碰鉴权、不增网络面；
代价是提示在页面下次加载后才出现。

**与 dsh-cost-meter 的关系**：cost-meter 曾有自己的 `DEFAULT_PEAK_HOLIDAYS` / `peakHolidays` 配置，规则相同（周末/假日=谷，
调休上班的周末=谷），但它的表停在 2026-10-07 且**是本插件读不到的独立配置**。本插件用的是自己的 `PEAK_WINDOWS` 与
`HOLIDAYS`——若用户改了 cost-meter 的窗口/假期，需要两处手工同步。不要依赖它。

**版本轨迹**：1.0.0 首版（同日 5 次未编号调整：位置定型、文案、规则改官方口径、红/绿圆标、倒计时）；1.1.0 内置 2027 假期
（29 天）+ `nextFlip` 候选法；1.2.0 方案 B（Host 每日查 holiday-cn + 注入 + 提示行）+ 修 `inject: ['timer']`；1.2.1 提示文案
自包含；1.2.2 文档版本记录；1.2.3 公开准备（MIT、.gitignore、.gitattributes、README Install）；1.2.4 补 2026 假期（62 条）；
1.2.5 放宽 engines 到 `^0.3.0-alpha.1`。

**托管**：GitHub 公开仓库 `githubdfh/dsh-peak-valley`，`master`，MIT，`Copyright 2026 githubdfh`；流程沿用用户 trading 仓库习惯
（git pull --rebase → 改 → status/diff → add → commit → push）。**仅本插件有远端**。

**选型记录**：法定假日自动更新评估过多个方案（12 月查一次→锁定一年被否：公告 10 月下旬–11 月中旬就发布、单点失败会锁死一年；
采用每日查当年+次年、拿到即提示的 B 方案）；运行时 token 消耗为 0（不注册 tool、不写 system prompt）。
1.2.2 的记录放在 `CHANGELOG.md` 末尾（决策记录、已知限制），改规则前先看。
