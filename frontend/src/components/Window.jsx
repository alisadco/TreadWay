import { useEffect, useRef } from 'react'
import Icon from './Icon'

// a pop-up window over the page; Esc closes it
export default function Window({ onClose, wide = false, children }) {
  const ref = useRef(null)
  useEffect(() => { if (!ref.current.open) ref.current.showModal() }, [])
  return <dialog ref={ref} className={wide ? 'window wide' : 'window'}
    onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose() } }} onClose={(e) => e.target === ref.current && onClose()}>{children}</dialog>
}

// the bar along the top of a window; the title comes first, then any buttons
export function WindowHead({ onClose, children }) {
  return (
    <header className="window-head">
      {children}
      <button className="btn-icon" type="button" aria-label="Close" onClick={onClose}><Icon name="remove" /></button>
    </header>
  )
}
