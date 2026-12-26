import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AuthForm from './AuthForm'
import CustomerWindow from './CustomerWindow'
import ShopSetup from './ShopSetup'
import {
  carErrors, columnProblem, customerErrors, firstError, itemErrors, paymentProblem, profileErrors,
  registerErrors, serviceErrors, stockErrors, tagProblem,
} from './validate'

afterEach(cleanup)

const customer = { firstName: 'Sam', phone: '313-555-0142' }
const car = { year: 2019, make: 'Honda', model: 'Civic' }
const item = { name: 'Tire', cost: 1, price: 2, quantity: 3, minQty: 1, maxQty: 4 }

describe('customers', () => {
  it.each(['3135550142', '(313) 555-0142', '313.555.0142', '+1 313 555 0142', '1-313-555-0142'])('accepts phone %s', (phone) =>
    expect(customerErrors({ ...customer, phone })).toEqual({}))
  it.each(['', '   ', '555-0142', '113-555-0142', '313-555-01421', '313-555-CARS'])('rejects phone "%s"', (phone) =>
    expect(customerErrors({ ...customer, phone })).toHaveProperty('phone'))
  it.each([['email', 'sam@'], ['email', 'sam@home'], ['state', 'Mich'], ['state', 'M1'], ['zip', '4820'], ['city', 'x'.repeat(81)], ['firstName', ' ']])(
    'rejects %s "%s"', (key, value) => expect(customerErrors({ ...customer, [key]: value })).toHaveProperty(key))
  it.each(['48201', '48201-1234', 'N9A 1A1', '', null])('accepts zip %s', (zip) => expect(customerErrors({ ...customer, zip })).toEqual({}))
})

describe('cars', () => {
  it('accepts a car without a VIN or plate', () => expect(carErrors({ ...car, vin: null, plate: '' })).toEqual({}))
  it.each([['year', 1899], ['year', 2999], ['year', 2019.5], ['make', ''], ['vin', '1HGCM82633A00435'], ['vin', 'OHGCM82633A004352'], ['plate', 'AB#1'], ['odoIn', -1]])(
    'rejects %s %s', (key, value) => expect(carErrors({ ...car, [key]: value })).toHaveProperty(key))
  it('allows a short VIN on an old car', () => expect(carErrors({ ...car, year: 1969, vin: '124379N500001' })).toEqual({}))
  it('keeps the odometer in order', () => {
    expect(carErrors({ ...car, odoIn: 100, odoOut: 99 })).toHaveProperty('odoOut')
    expect(carErrors({ ...car, odoIn: '', odoOut: 99 })).toEqual({})
  })
})

describe('money and stock', () => {
  it('accepts a normal item, even below zero in stock', () => expect(stockErrors({ ...item, quantity: -2 })).toEqual({}))
  it.each([['price', -1], ['price', 1.234], ['cost', ''], ['cost', 1000000], ['maxQty', 0]])('rejects %s %s', (key, value) =>
    expect(stockErrors({ ...item, [key]: value })).toHaveProperty(key))
  it('checks the items and discount of a service', () => {
    const service = { name: 'Tires', price: 5, items: [{ name: 'Tire', qty: '', price: 5 }] }
    expect(serviceErrors(service)).toEqual({})
    expect(serviceErrors({ ...service, items: [{ name: '', qty: 1, price: 5 }] })).toHaveProperty('items')
    expect(serviceErrors({ ...service, extra: { kind: 'discount', percent: true, value: 101 } })).toHaveProperty('extra')
    expect(serviceErrors({ ...service, extra: { kind: 'surcharge', percent: true, value: 101 } })).toEqual({})
    expect(itemErrors({ name: 'Tire', qty: -1, price: 1 })).toHaveProperty('qty')
  })
  it('limits payments to the balance', () => {
    expect(paymentProblem('10', 10)).toBe('')
    for (const bad of ['', '0', '-1', '10.01', '1.005']) expect(paymentProblem(bad, 10)).not.toBe('')
  })
  it('limits sales tax', () => {
    expect(profileErrors({ taxRate: 6.125 })).toEqual({})
    for (const taxRate of ['', 31, -1, 6.1234]) expect(profileErrors({ taxRate })).toHaveProperty('taxRate')
  })
})

describe('board', () => {
  const columns = [{ name: 'Estimate' }, { name: 'Invoice' }]
  it('needs a new column name', () => {
    expect(columnProblem('Waiting', columns)).toBe('')
    expect(columnProblem(' ', columns)).toBe('Column name is required.')
    expect(columnProblem(' invoice ', columns)).toContain('already have')
  })
  it('limits tags', () => {
    expect(tagProblem('Rush', [])).toBe('')
    expect(tagProblem('', [])).toBe('Tag name is required.')
    expect(tagProblem('Rush', Array(10).fill({}))).toContain('at most 10')
  })
})

describe('forms', () => {
  it('counts bytes, not letters, in a password', () =>
    expect(firstError(registerErrors({ fullName: 'A', email: 'a@b.com', password: 'é'.repeat(40) }))).toContain('too long'))

  it('explains what is missing instead of registering', () => {
    const onSubmit = vi.fn()
    render(<AuthForm mode="register" onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(onSubmit).not.toHaveBeenCalled()
    for (const message of ['Full name is required.', 'Email is required.', 'Password must have 8 to 72 characters.']) {
      expect(screen.getByText(message)).toBeTruthy()
    }
  })

  it('shows a problem after leaving a field, but not while it is empty', async () => {
    render(<ShopSetup onCreate={() => {}} onJoin={() => {}} />)
    fireEvent.blur(screen.getByLabelText('Shop name'))
    const phone = screen.getByLabelText('Phone (optional)')
    fireEvent.change(phone, { target: { value: '12' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.blur(phone)
    expect((await screen.findByRole('alert')).textContent).toBe('Phone must be a 10-digit US or Canadian number.')
  })

  it('does not send a customer with a bad email, and trims a good one', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn()
    const api = { addCustomer: vi.fn().mockResolvedValue({ id: 1, cars: [] }) }
    const onSaved = vi.fn()
    render(<CustomerWindow api={api} prefill={{ ...customer, firstName: ' Sam ' }} onSaved={onSaved} onClose={() => {}} />)
    const email = screen.getByLabelText('Email')
    const close = screen.getByLabelText('Close')
    fireEvent.change(email, { target: { value: 'sam@home' } })
    fireEvent.click(close)
    fireEvent.click(await screen.findByText('Cancel'))
    expect((await screen.findAllByText('Email must look like name@example.com.')).length).toBeGreaterThan(0)
    expect(api.addCustomer).not.toHaveBeenCalled()
    fireEvent.change(email, { target: { value: 'sam@home.com' } })
    fireEvent.click(close)
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(api.addCustomer).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Sam', email: 'sam@home.com' }))
    vi.unstubAllGlobals()
  })
})
