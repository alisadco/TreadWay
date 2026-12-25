const PATHS = {
  tire: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21',
  Workflow: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
  Inventory: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  Services: 'M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01',
  Reports: 'M4 20h16M7 16v-5M12 16V5M17 16V9',
  Shops: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6',
  'Account settings': 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 20.5c.8-3.8 4-5.5 8-5.5s7.200 1.700 8 5.500',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4.500 4.500',
  open: 'M6 9l6 6 6-6',
  close: 'M6 15l6-6 6 6',
  remove: 'M6 6l12 12M18 6L6 18',
}

// decoration only: whatever it sits in still needs words or an aria-label
export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
  )
}
