import TagPill from './TagPill'
import './TicketCard.css'

export const COLORS = ['#c81e1e', '#ea580c', '#f5c400', '#15803d', '#1d4ed8', '#7e22ce', '#db2777', '#4b5563']

export default function TagEditor({ tags, onChange, draft, onDraft }) {
  const { name, color } = draft
  const setName = (value) => onDraft({ name: value, color })
  const setColor = (value) => onDraft({ name, color: value })

  function add() {
    if (!name.trim() || tags.length >= 10) return
    onChange([...tags, { name: name.trim(), color }])
    setName('')
  }

  return (
    <fieldset className="tags">
      <legend>Tags</legend>
      {tags.map((tag, i) => (
        <button type="button" key={i} className="tag-remove" aria-label={`Remove tag ${tag.name}`}
          onClick={() => onChange(tags.filter((_, n) => n !== i))}>
          <TagPill {...tag} /> ✕
        </button>
      ))}
      <label>
        Tag name
        <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()} />
      </label>
      <button type="button" onClick={add}>Add tag</button>
      {COLORS.map((c) => (
        <button type="button" key={c} className="dot" aria-label={`Color ${c}`} aria-pressed={color === c}
          style={{ background: c }} onClick={() => setColor(c)} />
      ))}
      <input type="color" aria-label="Custom color" value={color} onChange={(e) => setColor(e.target.value)} />
    </fieldset>
  )
}
