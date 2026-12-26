import { useEffect, useState } from 'react'
import ask from './ask'
import { getBoard, getTickets, saveBoard } from '../api'

export default function ColumnManager({ shopId, onChanged }) {
  const [board, setBoard] = useState(null)
  const [error, setError] = useState('')
  const [dragged, setDragged] = useState(null)

  useEffect(() => {
    getBoard(shopId).then(setBoard).catch((e) => setError(e.message))
  }, [shopId])

  async function remove(column) {
    setError('')
    try {
      const tickets = await getTickets(shopId)
      const count = board.placements.filter((p) =>
        p.columnId === column.id && tickets.some((t) => t.id === p.ticketId)).length
      if (count > 0) {
        setError(`Move the ${count} ticket(s) out of “${column.name}” before deleting it.`)
        return
      }
      ask(`Delete the empty “${column.name}” column?`, 'Delete', () => removeEmpty(column))
    } catch (e) {
      setError(e.message)
    }
  }

  async function removeEmpty(column) {
    try {
      const next = {
        columns: board.columns.filter((c) => c.id !== column.id),
        placements: board.placements.filter((p) => p.columnId !== column.id),
      }
      await saveBoard(shopId, next)
      setBoard(next)
      onChanged()
    } catch (e) {
      setError(e.message)
    }
  }

  // moves the column at position "from" to position "to" and saves the new order
  async function reorder(from, to) {
    if (from === null || from === to || to < 0 || to >= board.columns.length) return
    const columns = [...board.columns]
    columns.splice(to, 0, ...columns.splice(from, 1))
    const next = { ...board, columns }
    setBoard(next)
    setError('')
    try {
      await saveBoard(shopId, next)
      onChanged()
    } catch (e) {
      setBoard(board)
      setError(e.message)
    }
  }

  return (
    <section className="box">
      <h3>Board columns</h3>
      <small>Drag to reorder; on a touch screen, press and hold first. Estimate always comes first and Invoice last.</small>
      {board?.columns.length === 0 && <span>No added columns yet.</span>}
      <ul className="column-list">
        {board?.columns.map((column, i) => (
          <li
            key={column.id}
            draggable
            onDragStart={(e) => { e.dataTransfer.setData('text/plain', column.id); setDragged(i) }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); reorder(dragged, i); setDragged(null) }}
            onDragEnd={() => setDragged(null)}
          >
            <span aria-hidden="true">☰</span>
            <span className="column-name">{column.name}</span>
            <button className="btn-icon" type="button" aria-label={`Move ${column.name} up`} disabled={i === 0}
              onClick={() => reorder(i, i - 1)}>↑</button>
            <button className="btn-icon" type="button" aria-label={`Move ${column.name} down`} disabled={i === board.columns.length - 1}
              onClick={() => reorder(i, i + 1)}>↓</button>
            <button className="btn-danger" type="button" onClick={() => remove(column)}>Delete</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
