import TicketCard from './TicketCard'

export default {
  title: 'Tickets/TicketCard',
  component: TicketCard,
  args: {
    id: 101,
    car: '2019 Honda Civic EX',
    customerName: 'Sam Carter',
    phone: '313-555-0142',
    service: 'Mount and balance 4 tires',
    price: 120,
  },
}

export const Estimate = {}
export const Deposit = { args: { paid: 40, plate: 'MI ABC123' } }
export const Paid = { args: { paid: 120, tags: [{ name: 'Rush', color: '#c81e1e' }] } }
export const LongText = {
  args: {
    car: '2022 Chevrolet Silverado 2500 HD High Country',
    service: 'Mount and balance 4 tires, replace valve stems, rotate spare and check alignment',
    price: 1249.99,
    phone: '',
  },
}
