import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Inventory from './Inventory'
import Services from './Services'
import ShopProfile from './ShopProfile'
import { printHtml } from './printHtml'
import { click, decide, server, tire, type, until, startFakeServer } from '../test/fakeServer'

vi.mock('./printHtml', async (original) => ({ ...await original(), printHtml: vi.fn() }))
startFakeServer()
beforeEach(() => printHtml.mockClear())

describe('inventory', () => {
  const open = async () => { render(<Inventory shopId={1} />); await screen.findByText('Tire') }
  const fill = (values) => Object.entries(values).forEach(([label, value]) => type(label, value))
  const bolt = { 'Item name': ' Bolt ', Cost: '1', 'Sell price': '2', Stock: '3', Min: '4', Max: '9' }
  const enter = () => fireEvent.keyDown(screen.getByLabelText('Max'), { key: 'Enter' })

  it('adds an item with Enter', async () => {
    await open()
    click('New item')
    enter()
    expect(screen.getByRole('alert').textContent).toBe('Item name is required.')
    fill({ ...bolt, Max: '3' })
    enter()
    expect(screen.getByRole('alert').textContent).toBe('Max can’t be lower than min.')
    expect(screen.getByLabelText('Max').getAttribute('aria-invalid')).toBe('true')
    expect(server.sent('/inventory')).toHaveLength(0)
    fill({ Max: '9' })
    enter()
    await until(() => expect(screen.queryByLabelText('Max')).toBeNull())
    expect(server.sent('/inventory')).toEqual([{ name: 'Bolt', cost: '1', price: '2', quantity: '3', minQty: '4', maxQty: '9' }])
  })

  it('saves an edit when clicking away, but not when moving between boxes', async () => {
    await open()
    click('Edit')
    fill({ Stock: '7' })
    fireEvent.blur(screen.getByLabelText('Stock'), { relatedTarget: screen.getByLabelText('Min') })
    expect(server.sent('/inventory')).toHaveLength(0)
    fireEvent.submit(screen.getByLabelText('Stock').closest('form'))
    fireEvent.blur(screen.getByLabelText('Stock'))
    await until(() => expect(server.sent('/inventory')[0]).toMatchObject({ id: 5, quantity: '7' }))
  })

  it('keeps the form open when the server refuses, and cancels', async () => {
    await open()
    server.refuse('POST /inventory', 400, 'No.')
    click('Edit')
    enter()
    expect((await screen.findByRole('alert')).textContent).toBe('No.')
    fireEvent.mouseDown(screen.getByText('Cancel'))
    click('Cancel')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByLabelText('Max')).toBeNull()
  })

  it('searches and deletes', async () => {
    await open()
    type('Search inventory', 'zzz')
    expect(screen.getByText('No items match.')).toBeTruthy()
    type('Search inventory', 'TIRE')
    click('Delete')
    decide('Delete Tire?', false)
    expect(server.sent('/inventory/5/delete')).toHaveLength(0)
    server.refuse('POST /inventory/5/delete', 500)
    click('Delete')
    decide('Delete Tire?')
    expect(await screen.findByRole('alert')).toBeTruthy()
    server.replies['POST /inventory/5/delete'] = undefined
    server.replies['GET /inventory'] = []
    click('Delete')
    decide('Delete Tire?')
    expect(await screen.findByText('No items yet.')).toBeTruthy()
  })

  it('finds a tire size typed without punctuation', async () => {
    server.replies['GET /inventory'] = [tire, { ...tire, id: 6, name: 'Defender 225/65R17' }]
    await open()
    type('Search inventory', '2256517')
    expect(screen.getByText('Defender 225/65R17')).toBeTruthy()
    expect(screen.queryByText('Tire')).toBeNull()
  })

  it('prints what to reorder', async () => {
    await open()
    click('Print reorder report')
    expect((await screen.findByRole('alert')).textContent).toContain('Nothing is below')
    server.replies['GET /inventory'] = [{ ...tire, quantity: 1 }]
    click('Print reorder report')
    await until(() => expect(printHtml).toHaveBeenCalled())
    expect(printHtml.mock.calls[0][0]).toContain('Total units to order: 7')
    server.refuse('GET /profile', 500)
    click('Print reorder report')
    await until(() => expect(screen.getByRole('alert').textContent).toContain('Could not load'))
  })

  it('says when it can’t be loaded', async () => {
    server.refuse('GET /inventory', 500)
    render(<Inventory shopId={1} />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})

describe('services', () => {
  const open = async () => { render(<Services shopId={1} />); await screen.findByDisplayValue('Four tires') }
  const saved = () => server.sent('/services').at(-1)?.services

  it('saves every change, and only the newest list', async () => {
    await open()
    fireEvent.change(screen.getByDisplayValue('Four tires'), { target: { value: 'Tires' } })
    fireEvent.change(screen.getByDisplayValue('Tires'), { target: { value: 'New tires' } })
    expect((await screen.findByRole('status')).textContent).toBe('Saved.')
    expect(server.sent('/services')).toHaveLength(1)
    expect(saved().map((s) => s.name)).toEqual(['New tires', 'Flat repair'])
  })

  it('doesn’t save a new service until it has a name', async () => {
    await open()
    click('New service')
    expect((await screen.findByRole('status')).textContent).toBe('A service without a name is not saved yet.')
    expect(saved()).toHaveLength(2)
    fireEvent.change(screen.getAllByLabelText('Service name')[0], { target: { value: 'Brakes' } })
    fireEvent.change(screen.getByLabelText('Add a part from inventory'), { target: { value: '5' } })
    type('Qty', '')
    await until(() => expect(JSON.parse(saved()[0].items)).toEqual([{ kind: 'part', inventoryId: 5, name: 'Tire', qty: 0, price: 100 }]))
  })

  it('explains a bad item', async () => {
    await open()
    fireEvent.click(screen.getAllByLabelText('Expand')[1])
    type('Item name', '')
    expect((await screen.findByRole('status')).textContent).toBe('Not saved yet. Item name is required.')
    expect(server.sent('/services')).toHaveLength(0)
  })

  it('duplicates, deletes and searches', async () => {
    await open()
    fireEvent.click(screen.getAllByLabelText('Expand')[0])
    click('Duplicate service')
    await until(() => expect(saved()?.map((s) => s.name)).toEqual(['Four tires', 'Four tires (copy)', 'Flat repair']))
    click('Delete service')
    await until(() => expect(saved()).toHaveLength(2))
    type('Search service', 'flat')
    expect(screen.getAllByLabelText('Service name')).toHaveLength(1)
  })

  it('works out labor hours from a charge', async () => {
    await open()
    fireEvent.click(screen.getAllByLabelText('Expand')[1])
    click('+ Labor')
    type('Charge', '75')
    expect(screen.getByLabelText('Hours').value).toBe('0.5')
    type('Rate', '100')
    expect(screen.getByLabelText('Hours').value).toBe('0.75')
    type('Rate', '0')
    expect(screen.getByLabelText('Hours').value).toBe('0')
    type('Hours', '2')
    fireEvent.click(screen.getAllByLabelText('Move down')[0])
    expect(screen.getAllByLabelText('Item name').map((i) => i.value)).toEqual(['Labor', 'Patch'])
    fireEvent.click(screen.getAllByLabelText('Remove item')[0])
    expect(screen.getAllByLabelText('Item name').map((i) => i.value)).toEqual(['Patch'])
  })

  it('says when it can’t be loaded', async () => {
    server.refuse('GET /services', 500)
    render(<Services shopId={1} />)
    expect(await screen.findByText('Could not load. Try again.')).toBeTruthy()
  })
})

describe('shop profile', () => {
  it('saves itself, but not while something is wrong', async () => {
    render(<ShopProfile shopId={1} />)
    fireEvent.change(await screen.findByLabelText(/^Sales tax/), { target: { value: '45' } })
    expect((await screen.findByRole('status')).textContent).toContain('Not saved yet')
    expect(server.sent('/profile')).toHaveLength(0)
    type(/^Sales tax/, '6')
    fireEvent.click(screen.getByRole('checkbox'))
    type(/^Address/, ' 2 Main ')
    await until(() => expect(screen.getByRole('status').textContent).toBe('Saved.'))
    expect(server.sent('/profile')).toEqual([expect.objectContaining({ taxRate: '6', taxLabor: true, address: '2 Main' })])
  })

  it('shrinks a logo to fit, and rejects other files', async () => {
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage })
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA')
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValueOnce({ width: 1280, height: 640 }).mockRejectedValueOnce(new Error()))
    render(<ShopProfile shopId={1} />)
    const input = await screen.findByLabelText(/^Logo/)
    fireEvent.change(input, { target: { files: [] } })
    fireEvent.change(input, { target: { files: [new File([], 'a.png')] } })
    expect((await screen.findByAltText('Shop logo')).src).toBe('data:image/png;base64,AAAA')
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 160, 640, 320)
    fireEvent.change(input, { target: { files: [new File([], 'a.txt')] } })
    await screen.findByRole('alertdialog')
    decide('could not be read as a picture')
    vi.restoreAllMocks()
  })

  it('says when it can’t be loaded', async () => {
    server.refuse('GET /profile', 500)
    render(<ShopProfile shopId={1} />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})
