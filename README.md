# DeepSeek peak and valley hours

> Maintainers: read [`CORE-BIBLE.md`](CORE-BIBLE.md) first (invariants, compatibility rules, pitfalls).

A DSH bundle that puts a small bar at the sidebar foot, directly above the account
(avatar) row, naming the DeepSeek API price period in force and counting down to
the next switch.

Following the official DeepSeek pricing footnote (2), in Beijing time (UTC+8):

- **DeepSeek Peak** — weekdays (Monday–Friday) 09:00–12:00 and 14:00–18:00,
  excluding Chinese public holidays. Peak prices are twice the off-peak prices.
  The dot is red.
- **DeepSeek Valley** — every other hour: nights, the 12:00–14:00 break, 18:00 to
  09:00, all weekend, and Chinese public holidays. Off-peak prices are half the
  peak prices. The dot is green.

The right end of the row is a live `HH:MM:SS` countdown to the next switch, with
the state it switches to (`→ Valley 02:41:07`). It re-scans the boundary when it
reaches zero, and again whenever the page becomes visible, so a hidden or
restored page never shows a stale number.

The bar itself reads only the local clock. The Host half makes at most one HTTPS
GET per year per day for the public holiday calendar described below — no user
data leaves the machine. Turning the bundle off in **Plugins** removes the row.

## Install

This repository is a DSH bundle: a package whose `package.json` declares
`dsh.bundle.patch`, so it installs as a local directory.

1. Clone it anywhere:

   ```
   git clone https://github.com/githubdfh/dsh-peak-valley.git
   ```

2. In DSH open **Plugins → Add plugin** and choose that directory — the folder
   holding `package.json`.
3. Enable the row, then refresh the page. The bar appears at the sidebar foot,
   directly above the account row.

It needs DSH `^0.4.0-alpha.2` (`engines.dsh`) and the Web GUI. To pick up a new
commit, `git pull` and toggle the row off and on again.

## Keeping the table current

The Host half checks the public [holiday-cn](https://github.com/NateScarlet/holiday-cn)
dataset for the current and next Beijing year once a day over jsDelivr, and
publishes the answer to the page as `__PEAK_VALLEY_HOLIDAY_STATUS__` (index
injection, read once at page load). When a year is published that the built-in
`HOLIDAYS` table does not cover, the bar adds one line under itself — `假期表 2028 待补 · 让 Agent 更新` —
and nothing else happens: the built-in table stays the only table the bar uses.

Updating is the same ten-line edit as before (add the dates to `HOLIDAYS`, bump
the version, reload). The check sends no user data, runs at activation and every
24 hours, and costs at most two small GETs per day. A failed check is silent —
the built-in table keeps working — and leaves one
`peak-valley: holiday dataset checked …` line at info level.

## Limitations

- **Chinese public holidays are listed** in `HOLIDAYS` (`client.js`) for the
  **current year and the next one**: 2026 (国务院办公厅 2025 年 11 月安排) and
  2027 ([国办发明电〔2026〕10号](https://www.gov.cn/zhengce/zhengceku/202611/content_7085102.htm)).
  A holiday on a weekday is off-peak. 调休 workdays that fall on a weekend
  (2026: 2/14, 2/28, 5/9, 9/20, 10/10; 2027: 1/31, 2/14, 5/8, 9/26, 10/9) stay
  off-peak through the weekend rule — the official wording is "周一至周五
  （不含法定节假日）", so a weekend shift is not a peak day. When the next year's
  arrangement is published, add it and drop the year that has ended; a finished
  year no longer raises the update hint.
- The row is hidden while the sidebar is collapsed to its 56 px rail, where the
  footer has no room for text.
- The update hint reflects the check that ran before the page loaded; a year
  discovered while the page is open appears after the next reload.
- `sidebar.footer.action` is one flex row. While any dynamic Cordis plugin is
  defined or running, the shipped Plugins row (`@deepseek-ai/dsh-client-ui-cordis`,
  `CordisPanel.tsx` returns `null` when its inventory is empty) renders in that
  same row and claims its full width, so this bar has no horizontal space and
  stays invisible. The bar never shrinks or clips the other row; with no dynamic
  Cordis plugin it is the row's only occupant and spans the column.

## Facts for maintenance

- Slot: `sidebar.footer.action` (declared by `@deepseek-ai/dsh-client-ui-sidebar`).
- Rule: `PEAK_WINDOWS` (minutes of the day) and `HOLIDAYS` in `client.js`.
- Holiday table: keep the current year + the next year, prune older years on update.
- Countdown: `nextFlip()` finds the boundary, `countdown()` formats it.
- Styles are component-local and use `--dsw-alias-*` theme tokens only.

## Versions

| Version | Date | Change |
| --- | --- | --- |
| 1.2.7 | 2026-12-27 | Inject `std:timer` for DSH 0.4.0-alpha.2+; narrow `engines.dsh` to `^0.4.0-alpha.2` |
| 1.2.6 | 2026-12-26 | Widen `engines.dsh` to `^0.3.0-alpha.1 \|\| ^0.4.0-alpha.1`; runtime code unchanged |
| 1.2.5 | 2026-12-12 | Declare DSH 0.3.0-alpha.1 support (`engines.dsh ^0.3.0-alpha.1`) |
| 1.2.4 | 2026-12-09 | Add the 2026 holiday table; the current year is now covered |
| 1.2.3 | 2026-12-06 | Public release preparation: license, gitignore, install docs |
| 1.2.2 | 2026-12-06 | Version record (`CHANGELOG.md`) |
| 1.2.1 | 2026-12-06 | Update-hint wording and indent |
| 1.2.0 | 2026-12-06 | Daily holiday-dataset check, update hint |
| 1.1.0 | 2026-12-06 | State Council 2027 holiday table, exact next-boundary search |
| 1.0.0 | 2026-11-23 | First release: footer bar with Peak/Valley and the countdown |

Every change from 1.1.0 on gets its own version. The full record — what changed,
why, and how it was verified — is in `CHANGELOG.md` (Chinese).
