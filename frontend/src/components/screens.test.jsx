import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AuthForm from './AuthForm'
import Items from './Items'

afterEach(cleanup)

it('sends the typed email and password', () => {
  const onSubmit = vi.fn()
  render(<AuthForm onSubmit={onSubmit} />)
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
  expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ email: 'a@b.com', password: 'secret123' }))
})

it('moves an item row up', () => {
  const onChange = vi.fn()
  const items = [{ kind: 'misc', name: 'Fee', qty: 1, price: 1 }, { kind: 'part', name: 'Tire', qty: 1, price: 2 }]
  render(<Items items={items} stock={[]} onChange={onChange} />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Move up' })[1])
  expect(onChange).toHaveBeenCalledWith([items[1], items[0]])
})
