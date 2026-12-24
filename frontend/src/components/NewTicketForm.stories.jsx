import { fn } from 'storybook/test'
import NewTicketForm from './NewTicketForm'

const customer = {
  id: 1,
  name: 'Sam Carter',
  cars: [{ id: 1, year: 2019, make: 'Honda', model: 'Civic', color: 'Blue' }],
}

export default {
  title: 'Tickets/NewTicketForm',
  component: NewTicketForm,
  // type any 10-digit number to see the returning customer
  args: { findCustomers: async () => [customer], onSave: fn(), onCancel: fn() },
}

export const Default = {}
