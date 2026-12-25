import CardTags from './CardTags'
import { money } from './money'

const CAR_COLORS = {
  White: '#fff', Black: '#111', Gray: '#7a7f85', Silver: '#c9cdd2', Blue: '#1d4ed8', Red: '#c81e1e',
  Green: '#15803d', Brown: '#6f4e37', Tan: '#d2b48c', Yellow: '#f5c400', Orange: '#ea580c',
}

// "Flat repair, Flat repair" becomes "Flat repair x2"
function groupServices(service) {
  const counts = new Map()
  for (const name of (service || '').split(', ').filter(Boolean)) {
    counts.set(name, (counts.get(name) || 0) + 1)
  }
  return [...counts]
}

export default function TicketCard({ id, car, customerName, phone, service, price, plate, tags = [], paid = 0, onTags }) {
  const paint = CAR_COLORS[car?.split(' ')[0]]

  const services = groupServices(service)

  return (
    <article className="ticket">
      <header>
        <span>#{id}</span>
        {plate && <span className="plate">{plate}</span>}
      </header>
      <h3 title={car}>
        {paint && <span className="car-swatch" style={{ background: paint }} aria-hidden="true" />}
        {car || 'No vehicle'}
      </h3>
      <div className="ticket-customer">
        <span>{customerName || 'No customer'}</span>
        {phone ? <a href={`tel:${phone}`}>{phone}</a> : <span>No phone</span>}
      </div>
      {services.length > 0 && (
        <p className="ticket-service" title={services.map(([name, n]) => (n > 1 ? `${name} x${n}` : name)).join(', ')}>
          {services.map(([name, n], i) => (
            <span key={name}>
              {i > 0 && ', '}
              {name}
              {n > 1 && <> <span className="service-count">x{n}</span></>}
            </span>
          ))}
        </p>
      )}
      {(onTags || tags.length > 0) && <CardTags tags={tags} onSave={onTags} />}
      <footer>
        {paid > 0 && (
          <span className={paid >= price ? 'badge good' : 'badge'}>{paid >= price ? 'Paid' : `Deposit ${money(paid)}`}</span>
        )}
        <strong className="ticket-price">{money(price)}</strong>
      </footer>
    </article>
  )
}
