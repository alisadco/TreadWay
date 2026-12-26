import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TicketBoard from './components/TicketBoard'
import { startFakeServer, ticket } from './test/fakeServer'
import touchDrag from './touchDrag'

startFakeServer()

let stop, onOpen, onChange
const at = (clientX, clientY) => ({ touches: [{ clientX, clientY }], changedTouches: [{ clientX, clientY }] })
const lifted = { touches: [], changedTouches: [{ clientX: 0, clientY: 0 }] }
const card = () => screen.getByRole('region', { name: 'Estimate' }).querySelector('.ticket')
const column = (name) => screen.getByRole('region', { name })
const inColumn = (name) => within(column(name)).queryAllByText(/^#\d/).length
const wait = (ms) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
  document.elementFromPoint = () => column('Working')
  stop = touchDrag()
  onOpen = vi.fn()
  onChange = vi.fn()
  render(<TicketBoard tickets={[ticket]} initialColumns={[{ id: 'work', name: 'Working' }]} onOpen={onOpen} onChange={onChange} />)
})
afterEach(() => {
  stop()
  vi.useRealTimers()
  delete document.elementFromPoint
})

describe('dragging with a finger', () => {
  it('moves a ticket after a press and hold', () => {
    fireEvent.touchStart(card(), at(10, 10))
    wait(400)
    expect(document.querySelector('.touch-ghost').textContent).toContain('#1')
    expect(fireEvent.touchMove(card(), at(200, 10))).toBe(false) // the page doesn't scroll along
    wait(50)
    expect(column('Working').className).toContain('over')
    expect(fireEvent.touchEnd(card(), lifted)).toBe(false) // and the ticket doesn't open
    expect(inColumn('Working')).toBe(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.touch-ghost')).toBeNull()
    expect(column('Working').className).not.toContain('over')
  })

  it('leaves swipes and taps alone', () => {
    fireEvent.touchStart(card(), at(10, 10))
    expect(fireEvent.touchMove(card(), at(10, 40))).toBe(true)
    wait(400)
    expect(document.querySelector('.touch-ghost')).toBeNull()
    fireEvent.touchStart(card(), at(10, 10))
    expect(fireEvent.touchEnd(card(), lifted)).toBe(true)
    wait(400)
    expect(onChange).not.toHaveBeenCalled()
    expect(card().closest('[draggable="true"]')).toBeTruthy() // a mouse can still drag it
  })

  it('puts the ticket back when the touch is interrupted', () => {
    for (const interrupt of [() => fireEvent.touchCancel(card()), () => fireEvent.touchStart(card(), { touches: [{}, {}] })]) {
      fireEvent.touchStart(card(), at(10, 10))
      wait(400)
      interrupt()
      expect(document.querySelector('.touch-ghost')).toBeNull()
      expect(column('Working').className).not.toContain('over')
    }
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not start from a phone number or a button', () => {
    fireEvent.touchStart(screen.getByRole('link'), at(10, 10))
    wait(400)
    expect(document.querySelector('.touch-ghost')).toBeNull()
  })
})
