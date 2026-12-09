/**
 * Sidebar-foot bar that reports the DeepSeek API price period: Peak during the
 * official weekday peak windows and Valley (off-peak) for the rest of the week.
 * The row renders in `sidebar.footer.action`, directly above the account row.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-peak-valley',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'peak-valley'

    /**
     * Official peak windows in Beijing wall-clock minutes (DeepSeek pricing
     * page, footnote 2): weekdays 09:00–12:00 and 14:00–18:00, excluding
     * Chinese public holidays. Everything else is off-peak, including weekends
     * and holidays.
     */
    const PEAK_WINDOWS = [[9 * 60, 12 * 60], [14 * 60, 18 * 60]]

    /**
     * Chinese public holidays in Beijing, `YYYY-MM-DD`. A holiday on a weekday is
     * off-peak, which is what the pricing footnote excludes; the 调休 workdays the
     * same notices place on a weekend stay off-peak through the weekend rule
     * ("周一至周五（不含法定节假日）"), so only off-days are listed here.
     *
     * The table keeps the current year and the next one:
     *   2026 — 国务院办公厅 2025 年 11 月发布的 2026 年安排
     *   2027 — 国务院办公厅关于 2027 年部分节假日安排的通知 (国办发明电〔2026〕10号)
     * When the next year's arrangement is published, add it and drop the year that
     * has ended. The daily check in `index.js` only asks about the current and next
     * Beijing year, so a finished year can never raise the update hint.
     */
    const HOLIDAYS = new Set([
      // 2026 — 元旦
      '2026-01-01', '2026-01-02', '2026-01-03',
      // 2026 — 春节 (2/14、2/28 are 调休 Saturdays)
      '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19',
      '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23',
      // 2026 — 清明
      '2026-04-04', '2026-04-05', '2026-04-06',
      // 2026 — 劳动节 (5/9 is a 调休 Saturday)
      '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
      // 2026 — 端午
      '2026-06-19', '2026-06-20', '2026-06-21',
      // 2026 — 中秋
      '2026-09-25', '2026-09-26', '2026-09-27',
      // 2026 — 国庆 (9/20、10/10 are 调休 weekend workdays)
      '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05',
      '2026-10-06', '2026-10-07',
      // 2027 — 元旦
      '2027-01-01', '2027-01-02', '2027-01-03',
      // 春节: 除夕 to 正月初八 (1/31 and 2/14 are 调休 Sundays, not holidays)
      '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09',
      '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13',
      // 清明
      '2027-04-03', '2027-04-04', '2027-04-05',
      // 劳动节 (5/8 is a 调休 Saturday, not a holiday)
      '2027-05-01', '2027-05-02', '2027-05-03', '2027-05-04', '2027-05-05',
      // 端午
      '2027-06-09',
      // 中秋
      '2027-09-15',
      // 国庆 (9/26 and 10/9 are 调休 weekend workdays, not holidays)
      '2027-10-01', '2027-10-02', '2027-10-03', '2027-10-04', '2027-10-05',
      '2027-10-06', '2027-10-07',
    ])

    /** China Standard Time is a fixed UTC+8 offset with no daylight saving. */
    const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
    const MINUTE_MS = 60 * 1000
    const DAY_MS = 24 * 60 * 60 * 1000

    /** Days searched for the next boundary; covers the longest holiday break. */
    const SCAN_DAYS = 32

    /**
     * What the Host half published for this page: one daily check of the
     * maintained holiday dataset, shaped `{ read, byYear: { '2028': {...} } }`.
     * The page reads it once at load, so a discovery made later shows after the
     * next load; the built-in table below stays the only source the bar uses.
     */
    const STATUS = (() => {
      const injected = globalThis.__PEAK_VALLEY_HOLIDAY_STATUS__
      return injected !== null && typeof injected === 'object' ? injected : null
    })()

    const zh = {
      'state.peak': 'Peak',
      'state.valley': 'Valley',
      'tip.peak': 'DeepSeek 高峰时段：北京时间工作日 09:00–12:00、14:00–18:00（不含法定节假日），价格为空闲时段的两倍',
      'tip.valley': 'DeepSeek 空闲时段：高峰以外的时间，含周末与法定节假日（北京时间），价格为高峰时段的一半',
      'countdown': '→ {state} {time}',
      'hint.update': '假期表 {year} 待补 · 让 Agent 更新',
      'hint.tip': '让 Agent 更新本插件内置的法定节假日表',
    }
    const en = {
      'state.peak': 'Peak',
      'state.valley': 'Valley',
      'tip.peak': 'DeepSeek peak hours: weekdays 09:00–12:00 and 14:00–18:00 Beijing time, excluding Chinese public holidays; twice the off-peak price',
      'tip.valley': 'DeepSeek off-peak hours: outside those windows, including weekends and Chinese public holidays; half the peak price',
      'countdown': '→ {state} {time}',
      'hint.update': 'Holiday table {year} · ask the agent',
      'hint.tip': 'Ask the agent to update this plugin’s built-in holiday table',
    }

    const STYLE = `
.dsh-pv-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  margin: 8px 0 2px;
  padding: 0 8px;
  overflow: hidden;
  box-sizing: border-box;
  font-family: inherit;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pv-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-secondary);
}
.dsh-pv-bar[data-period='peak'] .dsh-pv-dot {
  background: var(--dsw-alias-state-error-primary);
}
.dsh-pv-bar[data-period='valley'] .dsh-pv-dot {
  background: var(--dsw-alias-state-success-primary);
}
.dsh-pv-label {
  flex: none;
  font-weight: 500;
  white-space: nowrap;
}
.dsh-pv-next {
  min-width: 0;
  margin-left: auto;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-pv-hint {
  margin: 2px 0 0;
  padding: 0 8px 0 20px;
  overflow: hidden;
  color: var(--dsw-alias-state-warn-primary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
`

    /** The Beijing wall clock of an instant, as a UTC-shifted Date. */
    function beijing(date) {
      return new Date(date.getTime() + BEIJING_OFFSET_MS)
    }

    /** Beijing wall-clock minute of the day, 0–1439. */
    function minuteOfDay(date) {
      const wall = beijing(date)
      return wall.getUTCHours() * 60 + wall.getUTCMinutes()
    }

    /** Beijing weekday, 0 = Sunday … 6 = Saturday. */
    function weekdayOf(date) {
      return beijing(date).getUTCDay()
    }

    /** Beijing calendar day, `YYYY-MM-DD`. */
    function dayKeyOf(date) {
      return beijing(date).toISOString().slice(0, 10)
    }

    /** Whether the instant falls in an official peak window. */
    function isPeakAt(date) {
      const weekday = weekdayOf(date)
      if (weekday === 0 || weekday === 6) return false
      if (HOLIDAYS.has(dayKeyOf(date))) return false
      const minute = minuteOfDay(date)
      return PEAK_WINDOWS.some(([from, to]) => minute >= from && minute < to)
    }

    /**
     * The first instant after `date` whose peak/off-peak state differs. Only
     * Beijing midnight and the window edges can flip the state, so walking those
     * candidates day by day is exact, cheap, and unaffected by a long holiday.
     */
    function nextFlip(date) {
      const peak = isPeakAt(date)
      const midnight = Math.floor((date.getTime() + BEIJING_OFFSET_MS) / DAY_MS) * DAY_MS - BEIJING_OFFSET_MS
      const offsets = [0]
      for (const [from, to] of PEAK_WINDOWS) offsets.push(from * MINUTE_MS, to * MINUTE_MS)
      for (let day = 0; day <= SCAN_DAYS; day += 1) {
        const base = midnight + day * DAY_MS
        for (const offset of offsets) {
          const at = base + offset
          if (at <= date.getTime()) continue
          if (isPeakAt(new Date(at)) !== peak) return new Date(at)
        }
      }
      // Unreachable: every week contains both states.
      return date
    }

    /** Whether the built-in table lists holidays for `year`. */
    function coversYear(year) {
      for (const day of HOLIDAYS) if (day.startsWith(`${year}-`)) return true
      return false
    }

    /**
     * Earliest year the Host reports as published that the built-in table does
     * not cover, or null. The table is code, so this is only an update hint.
     */
    function missingPublishedYear(currentYear) {
      if (STATUS === null || STATUS.read !== true) return null
      const byYear = STATUS.byYear
      if (byYear === null || typeof byYear !== 'object') return null
      for (const year of [currentYear, currentYear + 1]) {
        const entry = byYear[String(year)]
        if (entry !== null && typeof entry === 'object' && entry.available === true && !coversYear(year)) {
          return year
        }
      }
      return null
    }

    /** `HH:MM:SS` left until `milliseconds`, rounded up to the next second. */
    function countdown(milliseconds) {
      const total = Math.max(0, Math.ceil(milliseconds / 1000))
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      const pad = value => (value < 10 ? `0${value}` : `${value}`)
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    }

    /**
     * Peak/Valley row: a one-second countdown to the next switch, re-arming the
     * boundary scan when it reaches zero and on every return to the page.
     */
    function PeakValley({ wide, t }) {
      const [clock, setClock] = React.useState(() => {
        const now = Date.now()
        return { now, flip: nextFlip(new Date(now)).getTime() }
      })

      React.useEffect(() => {
        const tick = () => {
          const now = Date.now()
          setClock(previous => {
            if (now === previous.now) return previous
            return now >= previous.flip
              ? { now, flip: nextFlip(new Date(now)).getTime() }
              : { now, flip: previous.flip }
          })
        }
        const timer = window.setInterval(tick, 1000)
        // A hidden page throttles intervals, and bfcache restores skip them.
        const resync = () => {
          if (document.hidden) return
          tick()
        }
        document.addEventListener('visibilitychange', resync)
        window.addEventListener('pageshow', resync)
        return () => {
          window.clearInterval(timer)
          document.removeEventListener('visibilitychange', resync)
          window.removeEventListener('pageshow', resync)
        }
      }, [])

      // The 56px rail has no room beside the other footer row, so the bar
      // exists only in the expanded sidebar.
      if (!wide) return null

      const peak = isPeakAt(new Date(clock.now))
      const nextName = t(peak ? 'state.valley' : 'state.peak')
      const missing = missingPublishedYear(Number(dayKeyOf(new Date(clock.now)).slice(0, 4)))

      return h(React.Fragment, null,
        h('style', { key: 'style' }, STYLE),
        h('div', {
          key: 'bar',
          className: 'dsh-pv-bar',
          title: t(peak ? 'tip.peak' : 'tip.valley'),
          'data-period': peak ? 'peak' : 'valley',
        },
        h('span', { className: 'dsh-pv-dot', 'aria-hidden': 'true' }),
        h('span', { className: 'dsh-pv-label' }, t(peak ? 'state.peak' : 'state.valley')),
        h('span', { className: 'dsh-pv-next' },
          t('countdown', { state: nextName, time: countdown(clock.flip - clock.now) }))),
        missing === null ? null : h('div', {
          key: 'hint',
          className: 'dsh-pv-hint',
          title: t('hint.tip'),
        }, t('hint.update', { year: missing })))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'peak-valley: dictionaries')
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'peak-valley',
          order: 21,
          locale: NS,
        }, PeakValley))
      },
    }
  },
})
