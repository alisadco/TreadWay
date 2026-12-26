import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ShopBoard from './ShopBoard'
import { printHtml } from './printHtml'
import { ann, car, click, decide, rotate, server, ticket, tire, topWindow, type, until, startFakeServer } from '../test/fakeServer'

vi.mock('./printHtml', async (original) => ({ ...await original(), printHtml: vi.fn() }))
startFakeServer()
beforeEach(() => printHtml.mockClear())

const saves = () => server.sent('/tickets/1')
const lastSave = () => saves().at(-1)
const total = () => screen.getByText(/^Grand total/).textContent
const pick = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

async function openTicket(changes = {}) {
  server.replies['GET /tickets'] = [{ ...ticket, ...changes }]
  render(<ShopBoard shopId={1} shopName="Tires" />)
  fireEvent.click(await screen.findByText('#1', { exact: false }))
  await screen.findByText(/^Grand total/)
}

describe('services', () => {
  it('adds a canned service and saves the new total', async () => {
    await openTicket()
    await screen.findByText('Four tires ($400.00)')
    pick('Add a canned service', '0')
    expect(total()).toBe('Grand total: $420.00')
    await until(() => expect(saves()).toHaveLength(1))
    expect(lastSave()).toMatchObject({ customerId: 7, vehicleId: 3, odoIn: null })
    expect(lastSave().services.map((s) => [s.name, s.price])).toEqual([['Rotate', 20], ['Four tires', 400]])
    expect(await screen.findByText('All changes saved')).toBeTruthy()
  })

  it('won’t add more parts than are in stock', async () => {
    server.replies['GET /inventory'] = [{ ...tire, quantity: 3 }]
    await openTicket()
    expect((await screen.findByText(/^Four tires/)).textContent).toContain('out of stock')
    pick('Add a canned service', '0')
    expect(screen.getAllByText('Not enough Tire in stock (3 left).')).not.toHaveLength(0)
    expect(total()).toBe('Grand total: $20.00')
  })

  it('looks up a tire size and adds a set of four', async () => {
    server.replies['GET /inventory'] = [
      { ...tire, id: 6, name: 'Budget 225/65R17', quantity: 0 },
      { ...tire, id: 7, name: 'Value 225/65R17', quantity: 2 },
      { ...tire, id: 8, name: 'Defender 225/65R17', price: 150, quantity: 6 },
    ]
    await openTicket()
    type('Look up stock', 'zzz')
    expect(screen.getByText('No items match.')).toBeTruthy()
    type('Look up stock', '2256517')
    await screen.findByText('6 in stock')
    expect(screen.getAllByText(/225\/65R17$/).map((e) => e.textContent)).toEqual(['Value 225/65R17', 'Defender 225/65R17', 'Budget 225/65R17'])
    const button = (name) => screen.getByRole('button', { name })
    expect(button('Add 1 Budget 225/65R17').disabled).toBe(true)
    expect(button('Add 1 Value 225/65R17').disabled).toBe(false)
    expect(button('Add 4 Value 225/65R17').disabled).toBe(true)
    click('Add 4 Defender 225/65R17')
    expect(screen.getByLabelText('Look up stock').value).toBe('')
    expect(total()).toBe('Grand total: $620.00')
    await until(() => expect(lastSave()?.services[1]).toMatchObject({ name: 'Defender 225/65R17', price: 600 }))
    expect(JSON.parse(lastSave().services[1].items)).toEqual([{ kind: 'part', inventoryId: 8, name: 'Defender 225/65R17', qty: 4, price: 150 }])
  })

  it('stops at 30 services', async () => {
    server.replies['GET /tickets/1/services'] = Array(30).fill(rotate)
    await openTicket()
    await screen.findByText(/^Flat repair/)
    pick('Add a canned service', '1')
    expect(screen.getAllByText('A ticket can have at most 30 services.')).not.toHaveLength(0)
  })

  it('builds a service from items, with a percent discount', async () => {
    server.replies['GET /tickets/1/services'] = []
    await openTicket()
    click('+ New service')
    click('+ Labor')
    expect(screen.getByText('Name this service to save it.')).toBeTruthy()
    type('Service name', 'Brakes')
    type('Hours', '2')
    type('Amount', '10')
    pick('Dollars or percent', '%')
    expect(total()).toBe('Grand total: $270.00')
    expect(screen.getByText('Discount $30.00, now $270.00')).toBeTruthy()
    pick('Discount or surcharge', 'surcharge')
    await until(() => expect(lastSave()?.services[0].price).toBe(330))
    expect(JSON.parse(lastSave().services[0].extra)).toMatchObject({ base: 300, kind: 'surcharge', percent: true, value: 10 })
  })

  it('edits, collapses and removes a service', async () => {
    await openTicket()
    type('Price', '25')
    expect(total()).toBe('Grand total: $25.00')
    click('Expand')
    expect(screen.getByText('+ Misc')).toBeTruthy()
    click('Collapse')
    expect(screen.queryByText('+ Misc')).toBeNull()
    click('Remove service')
    await until(() => expect(lastSave()?.services).toEqual([]))
  })

  it('holds back a bad price and asks before closing', async () => {
    await openTicket()
    type('Price', '-5')
    expect((await screen.findAllByText('Not saved yet. Price must be 0 or more.')).length).toBeGreaterThan(0)
    expect(saves()).toHaveLength(0)
    click('Close')
    decide('Price must be 0 or more.\nClose without saving?', false)
    expect(total()).toBeTruthy()
    click('Close')
    decide('Close without saving?')
    expect(screen.queryByText(/^Grand total/)).toBeNull()
  })

  it('saves the last change when closed right away', async () => {
    await openTicket()
    type('Price', '33')
    click('Close')
    await until(() => expect(lastSave()?.services[0].price).toBe(33))
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

describe('tax', () => {
  beforeEach(() => { server.replies['GET /profile'].taxRate = 10 })

  it('updates an open ticket when the tax rate has changed', async () => {
    await openTicket()
    await until(() => expect(lastSave()?.services[0].price).toBe(22))
  })

  it('leaves an invoiced ticket at the rate it was billed', async () => {
    server.replies['GET /board'].placements = [{ ticketId: 1, columnId: 'invoice' }]
    server.replies['GET /tickets/1/services'] = [{ ...rotate, price: 21, extra: '{"base":20,"rate":5,"taxLabor":true}' }]
    await openTicket()
    expect(total()).toBe('Grand total: $21.00')
    await new Promise((done) => setTimeout(done, 50))
    expect(saves()).toHaveLength(0)
  })
})

describe('customer and vehicle', () => {
  it('fills in the only car of a customer who is picked', async () => {
    server.replies['GET /customers'] = [ann]
    await openTicket({ customerId: null, vehicleId: null })
    type('Customer', 'ann')
    fireEvent.click(await screen.findByText('Ann Lee, 3135550199, ann@example.com'))
    await until(() => expect(lastSave()).toMatchObject({ customerId: 7, vehicleId: 3 }))
    expect(server.requests.find((r) => r.path === '/customers').query).toBe('q=ann')
  })

  it('clears the vehicle, then the customer', async () => {
    await openTicket()
    fireEvent.click(screen.getAllByText('Clear')[1])
    await until(() => expect(lastSave()).toMatchObject({ customerId: 7, vehicleId: null }))
    fireEvent.focus(screen.getByLabelText('Vehicle')) // offers the customer's own cars
    fireEvent.click(screen.getByText('Red 2019 Honda Fit (ABC123)'))
    await until(() => expect(lastSave()).toMatchObject({ vehicleId: 3 }))
    fireEvent.click(screen.getAllByText('Clear')[0])
    await until(() => expect(lastSave()).toMatchObject({ customerId: null, vehicleId: null }))
  })

  it('finds a car by plate and can add an owner to it', async () => {
    const bob = { ...ann, id: 8, name: 'Bob', cars: [] }
    server.replies['GET /cars'] = [{ car, owners: [ann] }]
    server.replies['GET /customers/8'] = bob
    await openTicket({ customerId: 8, vehicleId: null })
    type('Vehicle', 'abc')
    expect(await screen.findByText('Red 2019 Honda Fit (ABC123): Ann Lee')).toBeTruthy()
    server.replies['GET /customers/8'] = { ...bob, cars: [car] }
    fireEvent.click(screen.getByText('Add Bob as owner of Red 2019 Honda Fit (ABC123)'))
    await until(() => expect(lastSave()).toMatchObject({ customerId: 8, vehicleId: 3 }))
    expect(server.sent('/customers/8/cars/3')).toHaveLength(1)
  })

  it('goes from a new customer to a new car', async () => {
    const saved = { ...ann, cars: [] }
    server.replies['POST /customers'] = saved
    server.replies['POST /customers/7/cars'] = car
    await openTicket({ customerId: null, vehicleId: null })
    fireEvent.focus(screen.getByLabelText('Customer'))
    type('Customer', '3135550199')
    fireEvent.click(await screen.findByText('+ New customer'))
    expect(topWindow().getByLabelText('Phone number').value).toBe('3135550199')
    type('First', 'Ann', topWindow())
    click('+ Add car', topWindow())
    await until(() => expect(topWindow().getByText('Vehicle details')).toBeTruthy())
    for (const [label, value] of [['Year', '2019'], ['Make', 'Honda'], ['Model', 'Fit'], ['Odometer in', '10']]) type(label, value, topWindow())
    click('Close', topWindow())
    await until(() => expect(lastSave()).toMatchObject({ customerId: 7, vehicleId: 3, odoIn: 10 }))
  })

  it('edits the customer and opens one of their cars', async () => {
    await openTicket()
    fireEvent.click(screen.getAllByText('Edit')[0])
    click('Red 2019 Honda Fit (ABC123)', topWindow())
    await until(() => expect(topWindow().getByText('Vehicle details')).toBeTruthy())
    click('Close', topWindow())
    fireEvent.click(screen.getAllByText('Edit')[1])
    expect(topWindow().getByLabelText('Make').value).toBe('Honda')
  })

  it('drops a car that was removed from the customer', async () => {
    await openTicket()
    fireEvent.click(screen.getAllByText('Edit')[0])
    server.replies['GET /customers/7'] = { ...ann, cars: [] }
    click('Remove', topWindow())
    decide('Remove Red 2019 Honda Fit')
    await until(() => expect(lastSave()).toMatchObject({ customerId: 7, vehicleId: null }))
  })
})

describe('payments', () => {
  const payment = { id: 9, method: 'CASH', amount: 20, date: '2026-01-02' }

  it('saves the ticket before taking the payment', async () => {
    await openTicket()
    pick('Method', 'CASH')
    expect(screen.getByLabelText('Amount ($)').value).toBe('20.00')
    server.replies['GET /tickets/1/payments'] = [payment]
    click('Record payment')
    expect(await screen.findByText('Paid in full')).toBeTruthy()
    expect(server.sent('/tickets/1/payments')).toEqual([{ method: 'CASH', amount: 20 }])
    const posts = server.requests.filter((r) => r.method === 'POST').map((r) => r.path)
    expect(posts.indexOf('/tickets/1')).toBeLessThan(posts.indexOf('/tickets/1/payments'))
  })

  it('takes a deposit but not more than the balance', async () => {
    server.replies['GET /tickets/1/payments'] = [{ ...payment, method: 'CARD', amount: 5 }]
    await openTicket()
    expect(await screen.findByText('Deposit paid: $5.00, $15.00 due')).toBeTruthy()
    type('Amount ($)', '15.01')
    click('Record payment')
    expect(screen.getByText('Enter an amount up to $15.00.')).toBeTruthy()
    expect(server.sent('/tickets/1/payments')).toHaveLength(0)
  })

  it('removes a payment, or says why not', async () => {
    server.replies['GET /tickets/1/payments'] = [payment]
    await openTicket()
    server.refuse('POST /tickets/1/payments/9/delete', 409, 'It is invoiced.')
    fireEvent.click(await screen.findByText('Remove'))
    decide('Remove this payment record?')
    expect(await screen.findByText('It is invoiced.')).toBeTruthy()
    server.replies['POST /tickets/1/payments/9/delete'] = undefined
    server.replies['GET /tickets/1/payments'] = []
    click('Remove')
    decide('Remove this payment record?')
    expect(await screen.findByText('Unpaid')).toBeTruthy()
  })

  it('only invoices a paid ticket', async () => {
    await openTicket()
    pick('Workflow status', 'invoice')
    expect(screen.getAllByText(/isn’t fully paid/)).not.toHaveLength(0)
    pick('Workflow status', 'work')
    await until(() => expect(server.sent('/board').at(-1).placements).toEqual([{ ticketId: 1, columnId: 'work' }]))
  })
})

describe('the rest of the ticket', () => {
  it('prints a receipt', async () => {
    server.replies['GET /tickets/1/services'] = [
      { ...rotate, price: 380, items: '[{"kind":"part","name":"Tire <x>","qty":4,"price":100}]', extra: '{"base":400,"kind":"discount","value":20}' },
      { ...rotate, price: 160, name: 'Work', items: '[{"kind":"labor","name":"Labor","qty":1,"price":150}]', extra: '{"base":150,"kind":"surcharge","value":10}' },
      { ...rotate, price: 30, name: 'Flat repair', items: '[{"kind":"misc","name":"Hidden patch","qty":1,"price":30}]' },
    ]
    server.replies['GET /tickets/1/payments'] = [{ id: 1, method: 'CARD', amount: 100, date: '2026-01-02' }, { id: 2, method: 'CASH', amount: 50, date: '2026-01-03' }]
    server.replies['GET /profile'].logo = 'data:image/png;base64,AAAA'
    await openTicket()
    click('Print')
    await until(() => expect(printHtml).toHaveBeenCalled())
    const page = printHtml.mock.calls[0][0]
    for (const text of ['Tire &lt;x&gt;', 'Includes discount', '-$20.00', 'Includes surcharge', '1 hr', 'Card payment, 2026-01-02', '$570.00', '$420.00', 'data:image/png']) expect(page).toContain(text)
    expect(page).not.toContain('Hidden patch') // canned services print as one line
  })

  it('says why printing failed', async () => {
    await openTicket()
    server.refuse('GET /profile', 500)
    click('Print')
    expect(await screen.findAllByText('Could not load. Try again.')).not.toHaveLength(0)
  })

  it('opens messages only when there is a customer', async () => {
    server.replies['GET /customers/7/messages'] = { messages: [], consent: true, configured: true, warning: '' }
    await openTicket()
    click('Message')
    expect(await screen.findByText('No messages yet.')).toBeTruthy()
    click('Close', topWindow())
    fireEvent.click(screen.getAllByText('Clear')[0])
    click('Message')
    expect(screen.getAllByText('Add a customer before sending a message.')).not.toHaveLength(0)
  })

  it('deletes the ticket after asking, without saving it again', async () => {
    await openTicket()
    type('Price', '99')
    server.replies['GET /tickets'] = []
    vi.stubGlobal('confirm', () => false) // what a browser does when its pop-ups are switched off
    click('Delete ticket')
    decide('Delete this ticket?')
    await until(() => expect(screen.queryByText(/^Grand total/)).toBeNull())
    expect(server.sent('/tickets/1/delete')).toHaveLength(1)
    expect(saves()).toHaveLength(0)
  })

  it('stays open when deleting is refused', async () => {
    await openTicket()
    server.refuse('POST /tickets/1/delete', 409, 'Remove its payments first.')
    click('Delete ticket')
    decide('Delete this ticket?')
    expect(await screen.findAllByText('Remove its payments first.')).not.toHaveLength(0)
  })

  it('says when the ticket can’t be loaded', async () => {
    server.refuse('GET /tickets/1/services', 500)
    render(<ShopBoard shopId={1} shopName="Tires" />)
    fireEvent.click(await screen.findByText('#1', { exact: false }))
    expect(await screen.findByText('Could not load. Try again.')).toBeTruthy()
  })
})
