import { useEffect, useState } from 'react'
import { ticketApi } from '../api'
import RevenueChart from './RevenueChart'
import { money } from './money'
import { dayBefore, periodName } from './periods'

const CHOICES = [['DAY', 'Day'], ['WEEK', 'Week'], ['MONTH', 'Month']]
const margin = ({ revenue, profit }) => (revenue > 0 ? `${Math.round((profit / revenue) * 100)}%` : '–')

export default function Reports({ shopId }) {
  const [by, setBy] = useState('DAY')
  const [ends, setEnds] = useState([]) // the last date of each earlier page that was opened
  const [report, setReport] = useState(null) // { by, rows }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const end = ends.at(-1)

  useEffect(() => {
    let current = true
    ticketApi(shopId).revenue(by, end)
      .then((rows) => { if (current) { setReport({ by, rows }); setError('') } })
      .catch((e) => current && setError(e.message))
      .finally(() => current && setLoading(false))
    return () => { current = false }
  }, [shopId, by, end])

  function change(nextBy, nextEnds) {
    if (nextBy === by && nextEnds.at(-1) === end) return
    setLoading(true)
    setBy(nextBy)
    setEnds(nextEnds)
  }

  if (!report) return error ? <p role="alert">{error}</p> : <p className="empty">Loading…</p>

  const { rows } = report
  const total = (key) => rows.reduce((sum, row) => sum + row[key], 0)
  const totals = { payments: total('payments'), revenue: total('revenue'), tax: total('tax'), cost: total('cost'), profit: total('profit') }
  const name = (row) => periodName(report.by, row.start)

  return (
    <div className="stack">
      <div className="bar">
        <div className="segmented" role="group" aria-label="Show revenue per">
          {CHOICES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={by === value} onClick={() => change(value, [])}>{label}</button>
          ))}
        </div>
        <button type="button" disabled={loading} onClick={() => change(by, [...ends, dayBefore(rows[0].start)])}>Earlier</button>
        <button type="button" disabled={loading || !ends.length} onClick={() => change(by, ends.slice(0, -1))}>Later</button>
        <span className="muted">{name(rows[0])} to {name(rows.at(-1))}</span>
      </div>
      {error && <p role="alert">{error}</p>}

      <div className={loading ? 'stack loading' : 'stack'}>
        <dl className="tiles">
          <div className="box"><dt>Revenue</dt><dd>{money(totals.revenue)}</dd></div>
          <div className="box"><dt>Cost of parts</dt><dd>{money(totals.cost)}</dd></div>
          <div className="box"><dt>Profit</dt><dd>{money(totals.profit)}</dd></div>
          <div className="box"><dt>Profit margin</dt><dd>{margin(totals)}</dd></div>
        </dl>
        <section className="box">
          <h3>Revenue and profit</h3>
          {totals.payments > 0
            ? <RevenueChart key={rows[0].start} by={report.by} rows={rows} />
            : <p className="empty">No payments were taken in this time.</p>}
        </section>
        <section className="box report-table">
          <table>
            <thead><tr><th>{CHOICES.find(([value]) => value === report.by)[1]}</th><th>Payments</th><th>Revenue</th><th>Sales tax</th><th>Cost of parts</th><th>Profit</th><th>Margin</th></tr></thead>
            <tbody>
              {rows.toReversed().map((row) => (
                <tr key={row.start} className={row.payments ? '' : 'quiet'}>
                  <td>{name(row)}</td><td>{row.payments}</td><td>{money(row.revenue)}</td><td>{money(row.tax)}</td>
                  <td>{money(row.cost)}</td><td>{money(row.profit)}</td><td>{margin(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <small>
          Money counts on the day it was paid. Revenue leaves out sales tax. Profit is revenue minus what the inventory parts cost you;
          it doesn’t subtract wages, rent, or parts that aren’t in Inventory.
        </small>
      </div>
    </div>
  )
}
