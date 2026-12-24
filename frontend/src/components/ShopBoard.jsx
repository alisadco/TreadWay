import { useEffect, useState } from 'react'
import TicketBoard from './TicketBoard'
import TicketEditor from './TicketEditor'
import { getBoard, getTickets, saveBoard, ticketApi } from '../api'
import Window from './Window'

export default function ShopBoard({ shopId, shopName, nav }) {
  const [query, setQuery] = useState('')
  const [board, setBoard] = useState(null)
  const [tickets, setTickets] = useState([])
  const [openId, setOpenId] = useState(null)
  const [version, setVersion] = useState(0) // redraws the board after a move from the ticket
  const [error, setError] = useState('')
  const api = ticketApi(shopId)
  const open = tickets.find((t) => t.id === openId)
  const refresh = async () => setTickets(await getTickets(shopId))
  const fail = (e) => setError(e.message)

  useEffect(() => {
    Promise.all([getBoard(shopId), getTickets(shopId)])
      .then(([b, t]) => { setTickets(t); setBoard(b) })
      .catch(fail)
  }, [shopId])

  function save(next) {
    setBoard(next)
    saveBoard(shopId, next).then(() => setError('')).catch(fail)
  }

  async function newTicket() {
    try {
      const { id } = await api.newTicket()
      await refresh()
      setOpenId(id)
    } catch (e) {
      fail(e)
    }
  }

  async function remove() {
    await api.deleteTicket(openId)
    setOpenId(null)
    await refresh()
  }

  const words = query.toLowerCase().trim()
  const shown = tickets.filter((t) =>
    [`#${t.id}`, t.car, t.customerName, t.phone, t.phone?.replace(/\D/g, ''), t.service, t.plate]
      .join(' ').toLowerCase().includes(words))

  function moveTicket(ticketId, columnId) {
    const rest = board.placements.filter((p) => p.ticketId !== ticketId)
    save({ ...board, placements: [...rest, { ticketId, columnId }] })
    setVersion((v) => v + 1)
  }

  if (!board) {
    return (
      <>
        <header className="topbar"><strong>{shopName}</strong>{nav}</header>
        {error ? <p role="alert">{error}</p> : <p>Loading…</p>}
      </>
    )
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <header className="topbar">
        <div className="topbar-left">
          <input type="search" aria-label="Search tickets" placeholder="Search" value={query}
            onChange={(e) => setQuery(e.target.value)} />
          <button className="new-button" onClick={newTicket}>+ New ticket</button>
        </div>
        <strong>{shopName}</strong>
        {nav}
      </header>
      {open && (
        <Window key={open.id} onClose={() => setOpenId(null)}>
        <TicketEditor ticket={open}
          columns={[{ id: 'estimate', name: 'Estimate' }, ...board.columns, { id: 'invoice', name: 'Invoice' }]}
          columnId={board.placements.find((p) => p.ticketId === open.id)?.columnId ?? 'estimate'}
          onMove={(columnId) => moveTicket(open.id, columnId)} api={api} onDelete={remove} onChanged={refresh}
          onClose={() => setOpenId(null)}
          onSaved={async () => { await refresh(); setOpenId(null) }} />
        </Window>
      )}
      <TicketBoard key={version} tickets={tickets} matches={(t) => shown.includes(t)} initialColumns={board.columns} initialPlacements={board.placements}
        onChange={save} onOpen={(t) => setOpenId(t.id)} />
    </>
  )
}
