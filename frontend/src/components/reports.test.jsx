import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Reports from './Reports'
import { dayBefore, periodName, shortName, ticksFor } from './periods'
import { click, server, until, startFakeServer } from '../test/fakeServer'

startFakeServer()

const row = (start, revenue, cost, payments = 1) => ({ start, payments, revenue, tax: revenue / 10, cost, profit: revenue - cost })
const none = (start) => row(start, 0, 0, 0)
const queries = () => server.requests.filter((r) => r.path === '/reports/revenue').map((r) => Object.fromEntries(new URLSearchParams(r.query)))
const tile = (name) => screen.getByText(name, { selector: 'dt' }).nextSibling.textContent

describe('reports', () => {
  it('adds up revenue, costs and profit, newest first', async () => {
    server.replies['GET /reports/revenue'] = [row('2026-03-01', 300, 100), none('2026-03-02'), row('2026-03-03', 100, 150)]
    render(<Reports shopId={1} />)
    await screen.findByText('Revenue and profit')
    expect(['Revenue', 'Cost of parts', 'Profit', 'Profit margin'].map(tile)).toEqual(['$400.00', '$250.00', '$150.00', '38%'])
    const cells = screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(cells[0]).toEqual(['Tue, Mar 3, 2026', '1', '$100.00', '$10.00', '$150.00', '-$50.00', '-50%'])
    expect(cells[1].at(-1)).toBe('–')
    expect(queries()).toEqual([{ by: 'DAY', zone: Intl.DateTimeFormat().resolvedOptions().timeZone }])
  })

  it('shows the numbers behind a bar', async () => {
    server.replies['GET /reports/revenue'] = [row('2026-03-01', 300, 100), row('2026-03-02', 20000, 21000)]
    render(<Reports shopId={1} />)
    const first = await screen.findByLabelText('Sun, Mar 1, 2026: revenue $300.00, profit $200.00')
    const tip = () => document.querySelector('.chart-tip')?.textContent
    fireEvent.pointerEnter(first)
    expect(tip()).toBe('Sun, Mar 1, 2026$300.00 Revenue$200.00 Profit')
    fireEvent.pointerLeave(document.querySelector('.chart-plot'))
    expect(tip()).toBeUndefined()
    const loss = screen.getByLabelText(/Mar 2/)
    fireEvent.focus(loss)
    expect(tip()).toContain('-$1,000.00 Profit')
    expect(loss.querySelector('.profit').className).toBe('profit below')
    fireEvent.blur(loss)
    expect(tip()).toBeUndefined()
  })

  it('changes the period and goes back in time', async () => {
    server.replies['GET /reports/revenue'] = (_, query) => (query.includes('MONTH') ? [none('2026-02-01'), none('2026-03-01')] : [none('2026-03-01')])
    render(<Reports shopId={1} />)
    expect(await screen.findByText('No payments were taken in this time.')).toBeTruthy()
    expect(screen.getByText('Later').disabled).toBe(true)
    click('Month')
    expect(await screen.findByText('February 2026 to March 2026')).toBeTruthy()
    click('Month') // already chosen
    click('Earlier')
    await until(() => expect(queries().at(-1)).toMatchObject({ by: 'MONTH', end: '2026-01-31' }))
    await until(() => expect(screen.getByText('Later').disabled).toBe(false))
    click('Later')
    await until(() => expect(queries()).toHaveLength(4))
    expect(queries().at(-1).end).toBeUndefined()
  })

  it('says when it can’t be loaded, and keeps what it had', async () => {
    server.refuse('GET /reports/revenue', 500)
    const { unmount } = render(<Reports shopId={1} />)
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load. Try again.')
    unmount()
    server.replies['GET /reports/revenue'] = [row('2026-03-01', 300, 100)]
    render(<Reports shopId={1} />)
    await screen.findByText('Revenue and profit')
    server.refuse('GET /reports/revenue', 500)
    click('Week')
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(tile('Revenue')).toBe('$300.00')
  })
})

it('names periods', () => {
  expect(periodName('WEEK', '2026-12-28')).toBe('Dec 28 – Jan 3, 2027')
  expect(periodName('MONTH', '2026-03-01')).toBe('March 2026')
  expect([shortName('MONTH', '2026-03-01'), shortName('DAY', '2026-03-01')]).toEqual(['Mar', 'Mar 1'])
  expect(dayBefore('2026-01-01')).toBe('2025-12-31')
})

it('picks round numbers for the chart', () => {
  expect(ticksFor([0])).toEqual([0, 25])
  expect(ticksFor([730, 200])).toEqual([0, 200, 400, 600, 800])
  expect(ticksFor([-40, 100])).toEqual([-50, 0, 50, 100])
  expect(ticksFor([-40])).toEqual([-40, -30, -20, -10, 0, 10])
})
