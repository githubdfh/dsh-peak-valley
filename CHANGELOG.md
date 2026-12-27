# 版本记录

现行版本以 `package.json` 的 `version` 为准。**从 1.1.0 起，每次改动都必须升版本并记录**；1.0.0 期间有数次同日调整未单独编号，统一列在该条目内。

## 版本策略

- **patch（1.2.x）**：文案、样式、提示等不影响峰谷判定的调整。
- **minor（1.x.0）**：功能、规则、数据源、节假日表等行为变化。
- 不使用 major：插件私有，只随本机的插件管理器安装。

## 1.2.7 — 2026-12-27 — 修复 DSH 0.4.0-alpha.2 起 timer 注入键

- 现象：升级到 `0.4.0-alpha.2` 后插件 `enabled=true` 但 `fiberPhase=pending`，Host 半不运行，节假日检查及 `webserver/index-inject` 注入失效；基础峰谷计算仍在客户端本地工作。
- 原因：DSH 0.4.0-alpha.2 把 Cordis 官方 Timer 服务迁到 `std` 命名空间，服务键由 `timer` 改为 `std:timer`（升级指引 `v0.4.0-alpha.2/cordis-std-timer`）。调用 `ctx.interval()` 的插件也必须注入新键；辅助方法仍混入 `ctx`。
- 修正：`index.js` 的 `export const inject` 改为 `['std:timer']`。`ctx.interval()` 调用处不变，无其他行为变化。
- 版本范围：`engines.dsh` 收紧为 `^0.4.0-alpha.2`。旧范围声称支持但实际无法在 0.3.x 或 0.4.0-alpha.1 激活；已核对 rc.1 仍提供 `std:timer`，caret 覆盖后续 0.4 预发布/RC/正式版。
- 验证：在 0.4.0-alpha.2 运行实例上重新组合后检查 `list_plugins` 为 `active`；另按 dsh-version 约定核对当前运行版本。

## 1.2.6 — 2026-12-26 — 适配 DSH 0.4.0-alpha.1

- 现象：`0.4.0-alpha.1` 发布在 `alpha` 标签，插件 `engines.dsh: ^0.3.0-alpha.1` 的 caret 只覆盖 0.3.x，闸门以 `incompatible-version` 拦下。
- 核对：逐项检查 `v0.4.0-alpha.1` 的 11 条升级指引——插件不使用被移除的 `agentCarrier` / `parentAgentOptionsForDelegation`、不注册 JobRegistry 或 workspace/follow、不依赖文件预览或辅助模型字段；服务键无关联子服务 `remote.` / `connection.` / `uiSession.`，`ctx.on` 只用两个参数。目标包仍提供 `ctx.interval`、`webserver/index-inject`、`ctx.slots` 和 `sidebar.footer.action`（仍以 `{ wide }` 渲染），无需改运行时代码。
- 修正：`engines.dsh` 改为 `^0.3.0-alpha.1 || ^0.4.0-alpha.1`，同时保留当前运行的 0.3.0-rc.5 与目标 0.4.0-alpha.1 加载资格。无运行时行为变化。

## 1.2.5 — 2026-12-12 — 适配 DSH 0.3.0-alpha.1

- 现象：DSH 升到 `0.3.0-alpha.1` 后，插件被拒绝加载（`incompatible-version`），因为 `engines.dsh` 仍写着 `^0.2.3-alpha.2`，该范围不含 `0.3.0` 系列。
- 核对：`ctx.interval`（cordis-plugin-timer）、`webserver/index-inject` 事件、`ctx.effect` 在 0.3.0-alpha.1 中均保留；客户端 `ctx.slots.register`（含 `id`/`order`/`locale` 选项）与 `sidebar.footer.action` 插槽（`{ wide }`）也未变；`docs/upgrade-guide/v0.2.3-alpha.4` 的 18 项变更未触及本插件用到的任何接口。
- 修正：`engines.dsh` 改为 `^0.3.0-alpha.1`（按 dsh-version 约定，下界即当前运行版本，含预发布后缀）。无运行时行为变化。

## 1.2.4 — 2026-12-09 — 补 2026 年假期表

- 现象：状态栏下方出现提示「假期表 2026 待补 · 让 Agent 更新」。经核查，提示本身是对的——内置表只有 2027，而 2026 是**当前年份**。
- 修正：按「当年 + 次年」的维护约定，把 2026 年 33 个假期日加入 `HOLIDAYS`（元旦 1/1–1/3、春节 2/15–2/23、清明 4/4–4/6、劳动节 5/1–5/5、端午 6/19–6/21、中秋 9/25–9/27、国庆 10/1–10/7），数据源为 holiday-cn 的 2026.json（其 `papers` 指向国务院办公厅 2025 年 11 月安排）。
- 调休上班日（2026-01-04、02-14、02-28、05-09、09-20、10-10）均为周末，按周末规则即谷价，不列入表。
- 表从 29 条增至 62 条；`coversYear(2026)` 变为 true，用真实状态 `{2026:available,2027:available}` 验证提示结果为 `null`；2028 号文件发布后（当前年 2027）仍会正确提示 2028。
- 维护约定写进 README：**保持「当年 + 次年」，更新时剔除已结束的年份**。

## 1.2.3 — 2026-12-06 — 公开发布准备

- 新增 `.gitignore`（`node_modules/`、编辑器与系统噪音、`*.log`、`*.tmp`）与 MIT `LICENSE`。
- README 新增 **Install** 一节（克隆 → Plugins → Add plugin → 刷新），并把「页面不发出任何数据」更正为实际情况：Host 半每天最多一次对公开日历的 GET，不携带用户数据。
- `package.json` 补充 `license`、`repository`、`keywords`。
- 无运行时行为变化。

## 1.2.2 — 2026-12-06 — 文档

- 新增本文件；README 增加版本表；`package.json` 的 `files` 收录 `CHANGELOG.md`。无行为变化。

## 1.2.1 — 2026-12-06 — 提示文案与对齐

- 提示行改为自包含动作文案：`假期表 {year} 待补 · 让 Agent 更新`（en：`Holiday table {year} · ask the agent`），不再只靠悬停提示解释。
- 提示行左缩进 20px，与状态栏里的 `Peak`/`Valley` 标签对齐（原为 8px，紧贴圆标）。
- 依据：UX 评审第 1、2 条；第 3 条（提示需刷新才生效）判定可接受，已写入 README 的限制。
- 验证：语法、两个语言文件、`application: applied`；像素未验证。

## 1.2.0 — 2026-12-06 — 方案 B：假期表更新提示

- Host 半新增：激活时查一次、之后每 24 小时一次，向 jsDelivr 上的 holiday-cn 取「本年 + 次年」两份按年 JSON；严格校验（年份自洽、真实日历日、假期天数 ≥ 3）后缓存在内存。
- 通过 `webserver/index-inject` 注入页面全局 `__PEAK_VALLEY_HOLIDAY_STATUS__`，客户端在页面加载时读取。
- Client：若某年已发布而内置 `HOLIDAYS` 未覆盖，在状态栏下方补一行提示；**不自动改写内置表**。
- 修复：Host 使用 `ctx.interval` 需要 `export const inject = ['timer']`，否则首次重载报 `cannot get property timer without inject`。
- 验证：Host 半单独对真实网络跑通（`2026: 39 天/33 假期`、`2027: 34 天/29 假期`，其中 2027 的 29 个假期日与内置表 29 条完全一致）；脏数据用例（错年份、假期 < 3、`2027-13-99`、`2027-02-30`）全部拒绝；客户端判定 6 组用例通过；线上 `application: applied`，插槽 occupant 正常。

## 1.1.0 — 2026-12-06 — 法定节假日表

- 内置 `HOLIDAYS` 改为国务院办公厅 2027 年安排（国办发明电〔2026〕10号）：元旦 1/1–1/3、春节 2/5–2/13、清明 4/3–4/5、劳动节 5/1–5/5、端午 6/9、中秋 9/15、国庆 10/1–10/7，共 29 天；调休上班的周末不列入，由周末规则判为谷价。
- `nextFlip` 由「分钟线性扫描 8 天」改为「北京零点 + 两个峰窗边界」候选法：修复 9 天春节等长假下找不到下一跳、倒计时卡在 `00:00:00` 的问题；单次约 55µs。
- 规则借鉴 dsh-cost-meter（假期日 = 谷、周末 = 谷、调休周末上班仍 = 谷）及其 `DEFAULT_PEAK_HOLIDAYS` 做法；该表止于 2026-10-07，故本插件补到 2027。
- 验证：元旦、除夕、调休周日、端午、中秋、国庆前后等边界用例；`order` 20 → 21 的变化证明新代码已热更新进页面。

## 1.0.0 — 2026-11-23 — 首版（含当日未编号调整）

- 首次安装：侧边栏底部 `sidebar.footer.action` 席位、头像行正上方的一行 Peak/Valley 提示；当时按北京时间 00:30–08:30 判谷（后证实为 2025 年旧方案）。
- 同日未编号调整：
  1. 位置定型：`order` 定为 20 后续 21；侧边栏收成窄栏时不渲染，避免与同一行的插件页按钮抢宽度。
  2. 文案：`DeepSeek Peak`/`DeepSeek Valley` 收为 `Peak`/`Valley`；右侧先为 `至 12:00`。
  3. 规则切换：改为官方定价页脚注(2)口径——工作日 09:00–12:00、14:00–18:00 为高峰，其余（含周末）为谷。
  4. 圆标：Peak 红（`--dsw-alias-state-error-primary`）、Valley 绿（`--dsw-alias-state-success-primary`）。
  5. 右侧改为距下次切换的 `时:分:秒` 倒计时，并标明目标状态（`→ Valley 02:41:07`）。
- 验证：语法与清单；00:30/08:30 与 09:00/12:00/14:00/18:00 边界用例；插槽 occupant 与 `order` 反映热更新；像素未验证。

## 决策记录

- **位置**：用户确认放在头像行正上方（官方 `sidebar.footer.action` 席位），不使用浮动 overlay。
- **规则**：以 DeepSeek 定价页脚注(2) 为准；00:30–08:30 属 2025 年错峰方案，已废弃。
- **数据源**：内置表是判定价格的唯一数据源；holiday-cn 只用于「是否有新表」的提示。
- **通信**：Host → 页面用 index 注入全局，不新增 HTTP 路由（避免鉴权面）；代价是提示在下次页面加载后生效。
- **已知限制**：调休上班的周末按谷价（与官方「周一至周五」措辞一致）；窄栏隐藏；与动态 Cordis 行共用同一行时让位。
