import { useEffect, useRef, useState } from 'react'
import ask from './ask'
import TicketBoard from './TicketBoard'
import TicketEditor from './TicketEditor'
import { getBoard, getTickets, saveBoard, ticketApi } from '../api'
import Window from './Window'
import Icon from './Icon'

export default function ShopBoard({ shopId, shopName }) {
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
  const unsaved = useRef('') // why the open ticket can't be saved, if anything

  function closeTicket() {
    if (!unsaved.current) return setOpenId(null)
    ask(`${unsaved.current}\nClose without saving?`, 'Close without saving', () => setOpenId(null))
  }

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

  async function saveTags(ticketId, tags) {
    try {
      await api.saveTags(ticketId, tags)
      await refresh()
      setError('')
      return true
    } catch (e) {
      fail(e)
      return false
    }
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
        <header className="topbar"><h2>Workflow</h2></header>
        {error ? <p role="alert">{error}</p> : <p className="empty">Loading…</p>}
      </>
    )
  }

  return (
    <>
      <header className="topbar">
        <h2>Workflow</h2>
        <div className="search">
          <Icon name="search" size={18} />
          <input type="search" aria-label="Search tickets" placeholder="Search customer, vehicle, plate, service or ticket #"
            maxLength={100} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={newTicket}>+ New ticket</button>
      </header>
      {error && <p role="alert">{error}</p>}
      {open && (
        <Window wide key={open.id} onClose={closeTicket}>
        <TicketEditor ticket={open} shopName={shopName}
          columns={[{ id: 'estimate', name: 'Estimate' }, ...board.columns, { id: 'invoice', name: 'Invoice' }]}
          columnId={board.placements.find((p) => p.ticketId === open.id)?.columnId ?? 'estimate'}
          onMove={(columnId) => moveTicket(open.id, columnId)} api={api} onDelete={remove} onChanged={refresh}
          onProblem={(problem) => { unsaved.current = problem }} onClose={closeTicket}
/>
        </Window>
      )}
      <TicketBoard key={version} tickets={tickets} matches={(t) => shown.includes(t)} initialColumns={board.columns} initialPlacements={board.placements}
        onChange={save} onTags={saveTags} onOpen={(t) => setOpenId(t.id)} />
    </>
  )
}
