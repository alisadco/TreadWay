import { useState } from 'react'
import TagPill from './TagPill'
import { COLORS } from './TagEditor'

const stop = (e) => e.stopPropagation() // keeps clicks and keys here from opening the ticket

export default function CardTags({ tags, onSave }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])

  async function add(e) {
    e.preventDefault()
    if (!name.trim() || tags.length >= 10) return
    if (await onSave([...tags, { name: name.trim(), color }])) {
      setName('')
      setOpen(false)
    }
  }

  return (
    <div className="ticket-tags" onClick={stop} onKeyDown={(e) => { stop(e); if (e.key === 'Escape') setOpen(false) }}>
      {tags.map((tag, i) => (open ? (
        <button type="button" key={i} className="tag-delete" aria-label={`Remove tag ${tag.name}`}
          onClick={() => onSave(tags.filter((_, n) => n !== i))}>
          <TagPill {...tag} /> ✕
        </button>
      ) : <TagPill key={i} {...tag} />))}
      {onSave && (
        <button type="button" className="tag-add" aria-label={open ? 'Close tags' : 'Add tag'} aria-expanded={open}
          onClick={() => setOpen(!open)}>{open ? '−' : '+'}</button>
      )}
      {open && (
        <form className="tag-form" onSubmit={add} draggable onDragStart={(e) => { e.preventDefault(); stop(e) }}>
          <input autoFocus aria-label="Tag name" placeholder="Tag name" maxLength={30} value={name}
            onChange={(e) => setName(e.target.value)} />
          {COLORS.map((c) => (
            <button type="button" key={c} className="tag-dot" aria-label={`Color ${c}`} aria-pressed={color === c}
              style={{ background: c }} onClick={() => setColor(c)} />
          ))}
          <button type="submit">Add</button>
        </form>
      )}
    </div>
  )
}
