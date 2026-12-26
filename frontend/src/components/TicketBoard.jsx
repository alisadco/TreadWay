import { useState } from 'react'
import { tell } from './ask'
import TicketCard from './TicketCard'
import { money } from './money'
import { columnProblem } from './validate'

const COLORS = ['#6b7280', '#1d4ed8', '#f5c400', '#15803d', '#b42318', '#7e22ce']
const ESTIMATE = { id: 'estimate', name: 'Estimate' }
const INVOICE = { id: 'invoice', name: 'Invoice' }
const PAGE = 20
// crypto.randomUUID only exists on https and localhost, so this works on a plain http server too
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
const SAMPLE_TICKETS = [
  { id: 101, car: 'Blue 2019 Honda Civic EX', customerName: 'Sam Carter', phone: '313-555-0142', service: 'Mount and balance 4 tires', price: 120 },
]

export default function TicketBoard({ tickets = SAMPLE_TICKETS, initialColumns = [], initialPlacements = [], onChange, onOpen, onTags, matches = () => true }) {
  const [columns, setColumns] = useState([ESTIMATE, ...initialColumns, INVOICE])
  const [limits, setLimits] = useState({})
  // the order of this list is the order of the cards
  const [layout, setLayout] = useState(initialPlacements)
  const [over, setOver] = useState(null) // the column a card is being dragged across
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  // tickets that haven't been moved yet belong to Estimate, after the arranged ones
  const places = new Map(layout.map((p, index) => [p.ticketId, { ...p, index }]))
  const columnOf = (ticket) => places.get(ticket.id)?.columnId || ESTIMATE.id
  const rank = (ticket) => places.get(ticket.id)?.index ?? layout.length + ticket.id
  const ordered = [...tickets].sort((a, b) => rank(a) - rank(b))

  // Estimate is always there, so only the added columns are saved
  function report(nextColumns, nextLayout) {
    onChange?.({
      columns: nextColumns.filter((c) => c.id !== ESTIMATE.id && c.id !== INVOICE.id),
      placements: nextLayout,
    })
  }

  function addColumn(e) {
    e.preventDefault()
    const title = name.trim()
    const problem = columnProblem(name, columns)
    if (problem) return setError(problem)
    const next = [...columns.slice(0, -1), { id: newId(), name: title }, INVOICE]
    setColumns(next)
    report(next, layout)
    close()
  }

  function close() {
    setAdding(false)
    setName('')
    setError('')
  }

  // puts a ticket in a column, above beforeId or at the bottom
  function move(ticketId, columnId, beforeId) {
    if (ticketId === beforeId) return
    const ticket = tickets.find((t) => t.id === ticketId)
    if (!ticket) return
    if (columnId === INVOICE.id && columnOf(ticket) !== INVOICE.id
        && !(ticket.price > 0 && ticket.paid >= ticket.price)) {
      tell('This ticket isn’t fully paid, so it can’t go to Invoice.')
      return
    }
    const next = ordered
      .map((t) => ({ ticketId: t.id, columnId: columnOf(t) }))
      .filter((p) => p.ticketId !== ticketId)
    const index = next.findIndex((p) => p.ticketId === beforeId)
    next.splice(index < 0 ? next.length : index, 0, { ticketId, columnId })
    setLayout(next)
    report(columns, next)
  }

  function dropOnCard(e, column, inColumn, index) {
    setOver(null)
    e.preventDefault()
    e.stopPropagation()
    const id = Number(e.dataTransfer.getData('text/plain'))
    if (!id) return
    // top half of a card means above it, bottom half means below it
    const box = e.currentTarget.getBoundingClientRect()
    const below = e.clientY > box.top + box.height / 2
    const rest = inColumn.slice(below ? index + 1 : index).filter((t) => t.id !== id)
    if (inColumn[index].id !== id) move(id, column.id, rest[0]?.id)
  }

  return (
    <div className="board">
      {columns.map((column, index) => {
        const inColumn = ordered.filter((t) => columnOf(t) === column.id && matches(t))
        const limit = limits[column.id] || PAGE
        return (
          <section
            key={column.id}
            aria-label={column.name}
            className={over === column.id ? 'board-column over' : 'board-column'}
            style={{ '--status': COLORS[index % COLORS.length] }}
            onDragOver={(e) => { e.preventDefault(); setOver(column.id) }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(null)
              const id = Number(e.dataTransfer.getData('text/plain'))
              if (id) move(id, column.id)
            }}
          >
            <header>
              <h2>{column.name}</h2>
              <span className="count">{inColumn.length}</span>
              <small>{money(inColumn.reduce((sum, t) => sum + Number(t.price || 0), 0))}</small>
            </header>
            <div
              className="board-list"
              onScroll={(e) => {
                const el = e.currentTarget
                // load the next batch once scrolled half way
                if (limit < inColumn.length && el.scrollTop >= (el.scrollHeight - el.clientHeight) / 2) {
                  setLimits({ ...limits, [column.id]: limit + PAGE })
                }
              }}
            >
              {inColumn.slice(0, limit).map((ticket, i) => (
                <div key={ticket.id} tabIndex={0} draggable
                  onKeyDown={(e) => e.key === 'Enter' && onOpen?.(ticket)}
                  onClick={(e) => !e.target.closest('a, button, label') && onOpen?.(ticket)}
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', ticket.id)}
                  onDragEnd={() => setOver(null)}
                  onDrop={(e) => dropOnCard(e, column, inColumn, i)}>
                  <TicketCard {...ticket} onTags={onTags && ((tags) => onTags(ticket.id, tags))} />
                </div>
              ))}
            </div>
          </section>
        )
      })}
      {adding ? (
        <form className="board-add box" onSubmit={addColumn}>
          <label>
            Column name
            <input autoFocus value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="bar">
            <button className="btn-primary" type="submit">Add column</button>
            <button type="button" onClick={close}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="board-add" onClick={() => setAdding(true)}>+ Add column</button>
      )}
    </div>
  )
}
