import { useState } from 'react'
import { money } from './money'
import { periodName, shortName, ticksFor } from './periods'

const SERIES = [['revenue', 'Revenue'], ['profit', 'Profit']]
const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2, minimumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' })

export default function RevenueChart({ by, rows }) {
  const [active, setActive] = useState(null)
  const ticks = ticksFor(rows.flatMap((r) => [r.revenue, r.profit]))
  const low = ticks[0]
  const high = ticks.at(-1)
  const percent = (value) => ((value - low) / (high - low)) * 100 // height above the bottom of the chart
  const label = high >= 10000 ? compact : whole
  const every = Math.ceil(rows.length / 8) // leaves room between the dates
  const shown = rows[active]

  return (
    <figure className="chart">
      <figcaption className="legend">
        {SERIES.map(([key, name]) => <span key={key}><i className={key} />{name}</span>)}
      </figcaption>
      <div className="chart-area">
        <div className="chart-ticks" aria-hidden="true">
          {ticks.map((t) => <span key={t} style={{ bottom: `${percent(t)}%` }}>{label.format(t)}</span>)}
        </div>
        <div className="chart-plot" onPointerLeave={() => setActive(null)}>
          {ticks.map((t) => <hr key={t} className={t === 0 ? 'zero' : ''} style={{ bottom: `${percent(t)}%` }} />)}
          {rows.map((row, i) => (
            <div key={row.start} className={active === i ? 'chart-slot active' : 'chart-slot'} tabIndex={0} role="img"
              aria-label={`${periodName(by, row.start)}: revenue ${money(row.revenue)}, profit ${money(row.profit)}`}
              onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
              {SERIES.map(([key]) => (
                <span key={key} className="chart-bar">
                  <i className={row[key] < 0 ? `${key} below` : key} style={{
                    bottom: `${percent(Math.min(0, row[key]))}%`, height: `${percent(Math.abs(row[key])) - percent(0)}%`,
                  }} />
                </span>
              ))}
              {(rows.length - 1 - i) % every === 0 && <small className={(rows.length - 1 - i) % (every * 2) ? 'extra' : ''} aria-hidden="true">{shortName(by, row.start)}</small>}
            </div>
          ))}
          {shown && (
            <div className="chart-tip" style={active < rows.length / 2
              ? { left: `${((active + 1) / rows.length) * 100}%` } : { right: `${(1 - active / rows.length) * 100}%` }}>
              <span>{periodName(by, shown.start)}</span>
              {SERIES.map(([key, name]) => <div key={key}><i className={key} /><strong>{money(shown[key])}</strong> {name}</div>)}
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}
