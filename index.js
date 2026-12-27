/**
 * Host half of the Peak/Valley bundle: once a day, ask the maintained
 * `holiday-cn` dataset whether this year's or next year's State Council
 * arrangement has been published, and publish that answer to the page as a
 * global the Client module reads. The Client only shows a hint — it never
 * applies a fetched table by itself, so the built-in table stays the single
 * source of truth until someone updates it.
 *
 * One HTTPS GET per year per day at most, against a public file of a few KB,
 * carrying no user data.
 */
const SOURCE_ROOT = 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master'
const GLOBAL_NAME = '__PEAK_VALLEY_HOLIDAY_STATUS__'
const DAY_MS = 24 * 60 * 60 * 1000
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 20_000

/** The daily check needs the timer service for its interval. */
// DSH 0.4.0-alpha.2 moved Cordis' timer service key to `std:timer`.
// The mixed-in ctx.interval() helper remains available with this inject.
export const inject = ['std:timer']

/** Beijing calendar year of an instant. */
function beijingYear(now = Date.now()) {
  return new Date(now + BEIJING_OFFSET_MS).getUTCFullYear()
}

/**
 * Accept a published year file only when it names its own year and carries a
 * plausible holiday list; anything else is reported as unavailable.
 */
function isDayKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function parseYearFile(value, year) {
  if (value === null || typeof value !== 'object') return null
  if (value.year !== year || !Array.isArray(value.days)) return null
  const days = value.days.filter(day => day !== null && typeof day === 'object'
    && isDayKey(day.date)
    && day.date.slice(0, 4) === String(year)
    && typeof day.isOffDay === 'boolean')
  const holidays = days.filter(day => day.isOffDay).length
  if (holidays < 3) return null
  return { days: days.length, holidays }
}

/** Read one year's dataset; never throws. */
async function readYear(year) {
  const url = `${SOURCE_ROOT}/${year}.json`
  const checkedAt = Date.now()
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
    if (response.status === 404) return { available: false, checkedAt }
    if (!response.ok) return { available: false, error: `HTTP ${response.status}`, checkedAt }
    const parsed = parseYearFile(await response.json(), year)
    if (parsed === null) return { available: false, error: 'invalid dataset', checkedAt }
    return { available: true, ...parsed, source: url, checkedAt }
  } catch (error) {
    return { available: false, error: error instanceof Error ? error.message : String(error), checkedAt }
  }
}

/** Publish the daily check and the hint seat. */
export function apply(ctx) {
  const status = { read: false, byYear: {} }
  let running = false

  const check = async () => {
    if (running) return
    running = true
    try {
      const year = beijingYear()
      const years = [year, year + 1]
      const entries = await Promise.all(years.map(async value => [String(value), await readYear(value)]))
      const byYear = {}
      for (const [key, value] of entries) byYear[key] = value
      status.read = true
      status.byYear = byYear
      const published = years.filter(value => byYear[String(value)].available === true)
      ctx.logger.info(`peak-valley: holiday dataset checked (${published.length === 0 ? 'nothing published' : `${published.join(', ')} available`})`)
    } finally {
      running = false
    }
  }

  ctx.on('webserver/index-inject', (table) => {
    table.push({ kind: 'global', name: GLOBAL_NAME, value: status })
  })

  ctx.effect(() => ctx.interval(() => { void check() }, DAY_MS), 'peak-valley: daily holiday dataset check')

  void check().catch((error) => {
    ctx.logger.warn(error instanceof Error ? error : new Error(String(error)))
  })
}
