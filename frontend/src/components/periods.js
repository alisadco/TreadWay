// dates arrive as 2026-03-01 and mean that day here, not midnight in London
const dateOf = (text) => { const [y, m, d] = text.split('-').map(Number); return new Date(y, m - 1, d) }
const show = (date, options) => date.toLocaleDateString('en-US', options)
const DAY = { month: 'short', day: 'numeric' }

/** The full name of a period, such as "Mon, Mar 2, 2026", "Mar 2 – Mar 8, 2026" or "March 2026". */
export function periodName(by, start) {
  const date = dateOf(start)
  if (by === 'MONTH') return show(date, { month: 'long', year: 'numeric' })
  if (by === 'DAY') return show(date, { weekday: 'short', ...DAY, year: 'numeric' })
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 6)
  return `${show(date, DAY)} – ${show(end, { ...DAY, year: 'numeric' })}`
}

export const shortName = (by, start) => show(dateOf(start), by === 'MONTH' ? { month: 'short' } : DAY)

export function dayBefore(start) {
  const date = dateOf(start)
  date.setDate(date.getDate() - 1)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

/** Round numbers for the side of a chart, always including 0. */
export function ticksFor(values) {
  const high = Math.max(0, ...values)
  const low = Math.min(0, ...values)
  const rough = (high - low || 100) / 4
  const size = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * size).find((n) => n >= rough)
  const first = Math.floor(low / step)
  const last = Math.max(Math.ceil(high / step), 1)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}
