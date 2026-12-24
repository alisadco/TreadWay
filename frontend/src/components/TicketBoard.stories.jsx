import TicketBoard from './TicketBoard'

export default {
  title: 'Tickets/TicketBoard',
  component: TicketBoard,
}

export const EstimateOnly = {}
export const WithColumns = {
  args: { initialColumns: [{ id: 'a', name: 'Waiting' }, { id: 'b', name: 'In the bay' }] },
}
