import { useEffect, useRef } from 'react'
import './TicketWindow.css'

// a pop-up window over the page; Esc closes it
export default function Window({ onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { if (!ref.current.open) ref.current.showModal() }, [])
  return <dialog ref={ref} className="ticket-window"
    onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose() } }} onClose={(e) => e.target === ref.current && onClose()}>{children}</dialog>
}
