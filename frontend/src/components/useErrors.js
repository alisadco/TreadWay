import { useEffect, useRef, useState } from 'react'

// decides when a field's error is shown: after leaving a filled-in field, or after trying to save
export default function useErrors(errors) {
  const [seen, setSeen] = useState({})
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return {
    // spread these onto a <Field>
    field: (key) => ({
      error: seen.all || seen[key] ? errors[key] : '',
      onBlur: (e) => {
        if (!e.target.value) return
        // waits a moment, so a message appearing can't move the button being clicked
        timers.current.push(setTimeout(() => setSeen((s) => ({ ...s, [key]: true })), 250))
      },
    }),
    showAll: () => setSeen({ all: true }),
    hideAll: () => setSeen({}),
  }
}
