// dark text on light colors, white text on dark ones
function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? '#111' : '#fff'
}

export default function TagPill({ name, color }) {
  return <span className="tag-pill" style={{ background: color, color: textOn(color) }}>{name}</span>
}
