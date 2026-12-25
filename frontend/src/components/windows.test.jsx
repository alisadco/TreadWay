import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ticketApi } from '../api'
import CarWindow from './CarWindow'
import CustomerWindow from './CustomerWindow'
import Messages from './Messages'
import VinScanner from './VinScanner'
import Window from './Window'
import { decodeVin } from './vin'
import { ann, car, click, server, type, until, startFakeServer } from '../test/fakeServer'

const scanner = vi.hoisted(() => ({ start: vi.fn() }))
vi.mock('@zxing/browser', () => ({ BrowserMultiFormatReader: class { decodeFromConstraints = scanner.start } }))
vi.mock('./vin', async (original) => ({ ...await original(), decodeVin: vi.fn() }))
startFakeServer()

const VIN = '1HGCM82633A004352'
const visits = [{ id: 4, date: '2026-01-02', service: null, price: 5, odoIn: 100 }, { id: 5, date: '2026-01-03', service: 'Rotate', price: 20, odoIn: null }]

describe('car window', () => {
  function open(props) {
    const calls = { onSaved: vi.fn(), onClose: vi.fn(), onPickOwner: vi.fn(), onNewOwner: vi.fn() }
    render(<CarWindow api={ticketApi(1)} owner={ann} odo={{ odoIn: '', odoOut: '' }} {...calls} {...props} />)
    return calls
  }

  it('closes without saving when nothing changed', async () => {
    server.replies['GET /tickets'] = visits
    const { onClose, onSaved } = open({ car })
    expect(await screen.findByText('#4, 2026-01-02: No service, $5, odo 100')).toBeTruthy()
    click('Close')
    expect(onClose).toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('saves an edited car', async () => {
    const { onSaved, onClose } = open({ car })
    click('Blue')
    type('Year', '2020')
    type('Model', ' Civic ')
    click('Close')
    await until(() => expect(onClose).toHaveBeenCalled())
    expect(server.sent('/cars/3')[0]).toMatchObject({ year: 2020, model: 'Civic', color: 'Blue' })
    expect(onSaved).toHaveBeenCalledWith(ann, 3, { odoIn: '', odoOut: '' })
  })

  it('shows why the server refused', async () => {
    server.refuse('POST /cars/3', 409, 'Another car in this shop already has that VIN.')
    const { onClose } = open({ car })
    type('VIN', VIN)
    click('Close')
    expect(await screen.findByText(/already has that VIN/)).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('asks before closing with something missing', () => {
    confirm.mockReturnValue(false)
    const { onClose } = open()
    type('Make', 'Kia')
    click('Close')
    expect(confirm).toHaveBeenCalledWith('Year is required.\nClose without saving?')
    expect(onClose).not.toHaveBeenCalled()
    confirm.mockReturnValue(true)
    click('Close')
    expect(onClose).toHaveBeenCalled()
  })

  it('needs an owner, who can be searched for', async () => {
    confirm.mockReturnValue(false)
    server.replies['GET /customers'] = [ann]
    const { onPickOwner, onNewOwner } = open({ owner: null })
    for (const [label, value] of [['Year', 2019], ['Make', 'Kia'], ['Model', 'Rio']]) type(label, value)
    click('Close')
    expect(screen.getByText('Choose an owner first.')).toBeTruthy()
    type('Customer', 'ann')
    fireEvent.click(await screen.findByText(/^Ann Lee/))
    expect(onPickOwner).toHaveBeenCalledWith(ann)
    for (const [typed, prefill] of [['a@b.com', { email: 'a@b.com' }], ['Bo Di Li', { firstName: 'Bo', lastName: 'Di Li' }]]) {
      type('Customer', typed)
      click('+ New customer')
      expect(onNewOwner).toHaveBeenLastCalledWith(prefill)
    }
  })

  it('fills in a car from its VIN', async () => {
    decodeVin.mockResolvedValueOnce({ year: '2013', make: 'Toyota' }).mockRejectedValueOnce(new Error('Not responding.'))
    open()
    type('VIN', '123')
    click('Decode')
    expect(screen.getByText(/^A VIN is 17/)).toBeTruthy()
    type('VIN', VIN)
    click('Decode')
    expect(screen.getByText('Looking up…')).toBeTruthy()
    await until(() => expect(screen.getByLabelText('Make').value).toBe('Toyota'))
    fireEvent.click(await screen.findByText('Decode'))
    expect(await screen.findByText('Not responding.')).toBeTruthy()
  })

  it('scans a VIN with the camera', async () => {
    decodeVin.mockResolvedValue({ make: 'Honda' })
    const stop = vi.fn()
    scanner.start.mockImplementation(async (_, __, found) => {
      setTimeout(() => { found(null); found({ getText: () => 'nope' }); found({ getText: () => VIN }) })
      return { stop }
    })
    open()
    click('Scan')
    await until(() => expect(screen.getByLabelText('VIN').value).toBe(VIN))
    await until(() => expect(stop).toHaveBeenCalled()) // React stops the camera just after updating the page
  })
})

it('explains a blocked camera', async () => {
  scanner.start.mockRejectedValue(new Error())
  render(<VinScanner onScan={() => {}} />)
  expect(await screen.findByText(/camera could not be opened/)).toBeTruthy()
})

describe('customer window', () => {
  function open(props) {
    const calls = { onSaved: vi.fn(), onClose: vi.fn(), onAddCar: vi.fn(), onEditCar: vi.fn() }
    render(<CustomerWindow api={ticketApi(1)} customer={ann} {...calls} {...props} />)
    return calls
  }

  it('closes without saving when nothing changed', () => {
    const { onClose } = open()
    click('Close')
    expect(onClose).toHaveBeenCalled()
    expect(server.requests).toHaveLength(0)
  })

  it('saves an edit before opening a car', async () => {
    const { onSaved, onEditCar } = open()
    type('City', 'Detroit')
    click(/Red 2019/)
    await until(() => expect(onEditCar).toHaveBeenCalledWith(car))
    expect(server.sent('/customers/7')[0].city).toBe('Detroit')
    expect(onSaved).toHaveBeenCalledWith(ann)
  })

  it('shows history, or why it can’t', async () => {
    open()
    server.refuse('GET /tickets', 500)
    click('Customer history')
    expect(await screen.findByText('Could not load. Try again.')).toBeTruthy()
    server.replies['GET /tickets'] = visits
    click('Customer history')
    expect(await screen.findByText('#5, 2026-01-03: Rotate, $20')).toBeTruthy()
    expect(server.requests.at(-1).query).toBe('customerId=7')
  })

  it('can be closed without saving after a refusal', async () => {
    server.refuse('POST /customers/7', 400, 'No.')
    const { onClose } = open()
    type('City', 'Detroit')
    click('Close')
    await until(() => expect(onClose).toHaveBeenCalled())
    expect(confirm).toHaveBeenCalledWith('No.\nClose without saving?')
  })
})

describe('window', () => {
  it('closes with Esc, but ignores events from things inside it', () => {
    const onClose = vi.fn()
    render(<Window onClose={onClose}><video /></Window>)
    const dialog = screen.getByRole('dialog')
    fireEvent(dialog.firstChild, new Event('cancel', { bubbles: true }))
    fireEvent(dialog.firstChild, new Event('close', { bubbles: true }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    fireEvent(dialog, new Event('close'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('messages', () => {
  const chat = { messages: [], consent: true, configured: true, warning: '' }
  const text = (body, inbound = false) => ({ id: body, body, inbound, date: '2026-01-02T03:04:05Z' })
  const open = async (reply, customer = ann) => {
    server.replies['GET /customers/7/messages'] = { ...chat, ...reply }
    render(<Messages api={ticketApi(1)} customer={customer} car="Honda" total={20} shopName="Tires" />)
    await screen.findByRole('checkbox')
  }

  it('sends a pre-made message that says how to opt out the first time', async () => {
    await open()
    server.replies['POST /customers/7/messages'] = { error: '' }
    fireEvent.change(screen.getByLabelText('Pre-made messages'), { target: { value: '3' } })
    const body = 'Hi Ann, your estimate for the Honda is $20.00. Reply YES to approve or call us with questions. - Tires Reply STOP to opt out.'
    expect(screen.getByLabelText('Message').value).toBe(body)
    click('Send message')
    await until(() => expect(screen.getByLabelText('Message').value).toBe(''))
    expect(server.sent('/customers/7/messages')).toEqual([{ body }])
  })

  it('leaves the opt-out line off later messages', async () => {
    await open({ messages: [text('hello'), text('hi back', true)] }, { ...ann, firstName: null })
    expect(screen.getByText('hi back').className).toBe('in')
    fireEvent.change(screen.getByLabelText('Pre-made messages'), { target: { value: '0' } })
    expect(screen.getByLabelText('Message').value).toBe('Hi Ann, your Honda is ready for pick up. - Tires')
  })

  it('keeps the text when sending fails', async () => {
    await open()
    const box = screen.getByLabelText('Message')
    fireEvent.submit(box.closest('form')) // nothing typed, so nothing is sent
    fireEvent.change(box, { target: { value: 'hi' } })
    server.replies['POST /customers/7/messages'] = { error: 'Replied STOP.' }
    click('Send message')
    expect(await screen.findByText('Replied STOP.')).toBeTruthy()
    server.refuse('POST /customers/7/messages', 500)
    await until(() => expect(screen.getByText('Send message').disabled).toBe(false))
    click('Send message')
    expect(await screen.findByText(/Could not save/)).toBeTruthy()
    expect(box.value).toBe('hi')
    expect(server.sent('/customers/7/messages')).toHaveLength(2)
  })

  it('needs consent and Twilio', async () => {
    await open({ consent: false, configured: false })
    expect(screen.getByText(/Twilio is not set up/)).toBeTruthy()
    expect(screen.getByText('Send message').disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox'))
    await until(() => expect(server.sent('/customers/7/consent')).toEqual([{ agreed: true }]))
    server.refuse('POST /customers/7/consent', 500)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(await screen.findByText(/Could not save/)).toBeTruthy()
  })

  it('looks for replies every 10 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await open()
    server.replies['GET /customers/7/messages'] = { ...chat, messages: [text('new reply', true)] }
    await vi.advanceTimersByTimeAsync(10000)
    expect(await screen.findByText('new reply')).toBeTruthy()
    server.refuse('GET /customers/7/messages', 500)
    await vi.advanceTimersByTimeAsync(10000)
    expect(await screen.findByText(/Could not load/)).toBeTruthy()
    vi.useRealTimers()
  })
})
