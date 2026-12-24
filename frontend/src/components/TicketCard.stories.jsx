import TicketCard from './TicketCard'

export default {
  title: 'Tickets/TicketCard',
  component: TicketCard,
  args: {
    id: 101,
    status: 'Estimate',
    color: '#6b7280',
    car: '2019 Honda Civic EX',
    customerName: 'Sam Carter',
    phone: '313-555-0142',
    service: 'Mount and balance 4 tires',
    price: 120,
  },
}

export const Estimate = {}
export const InProgress = { args: { status: 'In progress', color: '#f5c400' } }
export const Done = { args: { status: 'Done', color: '#15803d' } }
export const LongText = {
  args: {
    car: '2022 Chevrolet Silverado 2500 HD High Country',
    service: 'Mount and balance 4 tires, replace valve stems, rotate spare and check alignment',
    price: 1249.99,
    phone: '',
  },
}
