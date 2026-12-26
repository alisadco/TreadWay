import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ColumnManager from './ColumnManager'
import ShopBoard from './ShopBoard'
import TicketBoard from './TicketBoard'
import { click, decide, server, ticket, type, until, startFakeServer } from '../test/fakeServer'

startFakeServer()

const other = { ...ticket, id: 2, customerName: 'Bob', service: 'Patch, Patch', price: 50, paid: 50, car: '', phone: null, plate: null }
const drag = (id) => ({ dataTransfer: { getData: () => String(id), setData: vi.fn() } })
const column = (name) => screen.getByRole('region', { name })
const cards = (name) => within(column(name)).queryAllByText(/^#\d/).map((c) => c.textContent)
const cardOf = (id) => screen.getByText(new RegExp(`^#${id}`)).closest('[draggable]')

function showBoard(props) {
  const onChange = vi.fn()
  render(<TicketBoard tickets={[ticket, other]} initialColumns={[{ id: 'work', name: 'Working' }]} onChange={onChange} {...props} />)
  return onChange
}

describe('moving tickets', () => {
  it('starts new tickets in Estimate and moves them by dragging', () => {
    const onChange = showBoard()
    expect(cards('Estimate')).toEqual(['#1', '#2'])
    fireEvent.drop(column('Working'), drag(1))
    expect(cards('Working')).toEqual(['#1'])
    expect(onChange).toHaveBeenCalledWith({
      columns: [{ id: 'work', name: 'Working' }],
      placements: [{ ticketId: 2, columnId: 'estimate' }, { ticketId: 1, columnId: 'work' }],
    })
  })

  it('puts a ticket above or below the card it is dropped on', () => {
    showBoard()
    const top = cardOf(1)
    top.getBoundingClientRect = () => ({ top: 0, height: 100 })
    fireEvent(top, Object.assign(new MouseEvent('drop', { bubbles: true, clientY: 10 }), drag(2)))
    expect(cards('Estimate')).toEqual(['#2', '#1'])
    const first = cardOf(2)
    first.getBoundingClientRect = () => ({ top: 0, height: 100 })
    fireEvent(first, Object.assign(new MouseEvent('drop', { bubbles: true, clientY: 90 }), drag(1)))
    expect(cards('Estimate')).toEqual(['#2', '#1'])
  })

  it('ignores things that aren’t tickets', () => {
    const onChange = showBoard()
    fireEvent.drop(column('Working'), drag('text'))
    fireEvent.drop(column('Working'), drag(99))
    fireEvent.drop(cardOf(1), drag('text'))
    fireEvent.drop(cardOf(1), drag(1))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('only lets paid tickets into Invoice', () => {
    showBoard()
    fireEvent.drop(column('Invoice'), drag(1))
    expect(alert).toHaveBeenCalled()
    expect(cards('Invoice')).toEqual([])
    fireEvent.drop(column('Invoice'), drag(2))
    expect(cards('Invoice')).toEqual(['#2'])
  })
})

describe('the board', () => {
  it('adds a column once it has a good name', () => {
    const onChange = showBoard()
    click(/Add column/)
    click('Add column')
    expect(screen.getByRole('alert').textContent).toBe('Column name is required.')
    type('Column name', 'working')
    click('Add column')
    expect(screen.getByRole('alert').textContent).toContain('already have')
    type('Column name', ' Parts ')
    click('Add column')
    expect(column('Parts')).toBeTruthy()
    expect(onChange.mock.calls[0][0].columns.map((c) => c.name)).toEqual(['Working', 'Parts'])
    click(/Add column/)
    click('Cancel')
    expect(screen.queryByLabelText('Column name')).toBeNull()
  })

  it('shows 20 tickets, then more while scrolling', () => {
    showBoard({ tickets: Array.from({ length: 30 }, (_, i) => ({ ...ticket, id: i + 1 })) })
    expect(cards('Estimate')).toHaveLength(20)
    fireEvent.scroll(column('Estimate').querySelector('.board-list'))
    expect(cards('Estimate')).toHaveLength(30)
  })

  it('opens a ticket by click or Enter, but not from its phone link', () => {
    const onOpen = vi.fn()
    showBoard({ onOpen })
    fireEvent.click(screen.getByText('3135550199'))
    expect(onOpen).not.toHaveBeenCalled()
    fireEvent.click(cardOf(1))
    fireEvent.keyDown(cardOf(2), { key: 'Enter' })
    fireEvent.keyDown(cardOf(2), { key: 'a' })
    expect(onOpen.mock.calls.map(([t]) => t.id)).toEqual([1, 2])
    const move = drag(1)
    fireEvent.dragStart(cardOf(1), move)
    expect(move.dataTransfer.setData).toHaveBeenCalledWith('text/plain', 1)
  })

  it('shows how many tickets a column has and what they add up to', () => {
    showBoard()
    expect(within(column('Estimate')).getByText('2')).toBeTruthy()
    expect(within(column('Estimate')).getByText('$70.00')).toBeTruthy()
    expect(within(column('Working')).getByText('$0.00')).toBeTruthy()
  })

  it('marks the column a card is dragged across', () => {
    showBoard()
    const marked = () => column('Working').classList.contains('over')
    fireEvent.dragOver(column('Working'))
    expect(marked()).toBe(true)
    fireEvent.dragLeave(column('Working'), { relatedTarget: document.body })
    expect(marked()).toBe(false)
    fireEvent.dragOver(column('Working'))
    fireEvent.dragEnd(cardOf(1))
    expect(marked()).toBe(false)
  })

  it('summarizes a ticket on its card', () => {
    showBoard({ tickets: [{ ...ticket, paid: 5 }, other, { ...ticket, id: 3, customerName: null, service: null, price: null }] })
    expect(screen.getByText('Deposit $5.00')).toBeTruthy()
    expect(screen.getByText('Paid')).toBeTruthy()
    expect(screen.getByText('x2').closest('p').title).toBe('Patch x2')
    expect(screen.getByText('No vehicle')).toBeTruthy()
    expect(screen.getByText('No phone')).toBeTruthy()
    expect(screen.getByText('No customer')).toBeTruthy()
  })
})

describe('the shop’s board', () => {
  const open = async () => {
    render(<ShopBoard shopId={1} shopName="Tires" />)
    await screen.findByText(/^#1/)
  }

  it('searches tickets', async () => {
    server.replies['GET /tickets'] = [ticket, other]
    await open()
    type('Search tickets', '313555')
    expect(cards('Estimate')).toEqual(['#1'])
    type('Search tickets', 'BOB')
    expect(cards('Estimate')).toEqual(['#2'])
  })

  it('creates and opens a ticket', async () => {
    await open()
    const blank = { ...ticket, id: 2, customerId: null, vehicleId: null }
    server.replies['POST /tickets'] = { id: 2 }
    server.replies['GET /tickets'] = [ticket, blank]
    server.replies['GET /tickets/2/services'] = []
    server.replies['GET /tickets/2/payments'] = []
    click('+ New ticket')
    expect(await screen.findByText('#2: New ticket')).toBeTruthy()
  })

  it('says when something can’t be saved or loaded', async () => {
    await open()
    server.refuse('POST /tickets', 500)
    click('+ New ticket')
    expect((await screen.findByRole('alert')).textContent).toContain('Could not save')
    server.refuse('POST /board', 409, 'Someone moved it.')
    fireEvent.drop(column('Working'), drag(1))
    expect(await screen.findByText('Someone moved it.')).toBeTruthy()
  })

  it('says when the board can’t be loaded', async () => {
    server.refuse('GET /board', 500)
    render(<ShopBoard shopId={1} shopName="Tires" />)
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load the board')
  })

  it('adds and removes tags on a card', async () => {
    await open()
    click('Add tag')
    click('Add')
    expect(screen.getByText('Tag name is required.')).toBeTruthy()
    type('Tag name', ' Rush ')
    click('Color #1d4ed8')
    server.refuse('POST /tickets/1/tags', 500)
    click('Add')
    expect(await screen.findByText(/Could not save/)).toBeTruthy()

    const tag = { name: 'Rush', color: '#f5c400' }
    server.replies['POST /tickets/1/tags'] = undefined
    server.replies['GET /tickets'] = [{ ...ticket, tags: [tag] }]
    click('Add')
    expect((await screen.findByText('Rush')).style.color).toBe('rgb(17, 17, 17)') // dark text on yellow
    expect(server.sent('/tickets/1/tags').at(-1)).toEqual({ tags: [{ name: 'Rush', color: '#1d4ed8' }] })

    click('Add tag')
    fireEvent.dragStart(screen.getByLabelText('Tag name').closest('form'))
    click('Remove tag Rush')
    await until(() => expect(server.sent('/tickets/1/tags').at(-1)).toEqual({ tags: [] }))
    fireEvent.keyDown(screen.getByLabelText('Tag name'), { key: 'Escape' })
    expect(screen.queryByLabelText('Tag name')).toBeNull()
  })
})

describe('managing columns', () => {
  const open = async (board) => {
    server.replies['GET /board'] = { columns: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], placements: [{ ticketId: 1, columnId: 'a' }, { ticketId: 99, columnId: 'b' }], ...board }
    const onChanged = vi.fn()
    render(<ColumnManager shopId={1} onChanged={onChanged} />)
    await until(() => expect(server.requests.length).toBeGreaterThan(0))
    return onChanged
  }
  const saved = () => server.sent('/board').at(-1).columns.map((c) => c.id)

  it('reorders with buttons and by dragging', async () => {
    const onChanged = await open()
    fireEvent.click(await screen.findByLabelText('Move A down'))
    await until(() => expect(onChanged).toHaveBeenCalledTimes(1))
    expect(saved()).toEqual(['b', 'a'])
    click('Move A up')
    await until(() => expect(saved()).toEqual(['a', 'b']))
    const rows = screen.getAllByRole('listitem')
    fireEvent.dragStart(rows[0], drag(''))
    fireEvent.dragOver(rows[1])
    fireEvent.drop(rows[1])
    fireEvent.dragEnd(rows[0])
    await until(() => expect(saved()).toEqual(['b', 'a']))
  })

  it('puts the order back when it can’t be saved', async () => {
    await open()
    server.refuse('POST /board', 500)
    fireEvent.click(await screen.findByLabelText('Move A down'))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getAllByRole('listitem')[0].textContent).toContain('A')
  })

  it('deletes only columns without tickets', async () => {
    const onChanged = await open()
    fireEvent.click((await screen.findAllByText('Delete'))[0])
    expect((await screen.findByRole('alert')).textContent).toContain('Move the 1 ticket(s) out of “A”')
    fireEvent.click(screen.getAllByText('Delete')[1])
    await screen.findByRole('alertdialog')
    decide('Delete the empty', false)
    expect(server.sent('/board')).toHaveLength(0)
    fireEvent.click(screen.getAllByText('Delete')[1])
    await screen.findByRole('alertdialog')
    decide('Delete the empty')
    await until(() => expect(onChanged).toHaveBeenCalled())
    expect(server.sent('/board')).toEqual([{ columns: [{ id: 'a', name: 'A' }], placements: [{ ticketId: 1, columnId: 'a' }] }])
    server.refuse('GET /tickets', 500)
    click('Delete')
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load tickets')
  })

  it('handles an empty or unreachable board', async () => {
    await open({ columns: [] })
    expect(await screen.findByText('No added columns yet.')).toBeTruthy()
    server.refuse('GET /board', 500)
    render(<ColumnManager shopId={1} />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})
