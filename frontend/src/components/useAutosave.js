import { useEffect, useRef } from 'react'

// saves shortly after `key` changes, and right away when the screen closes.
// key is a string of the data, or null while it is still loading
export default function useAutosave(key, save, onError) {
  const latest = useRef({})
  const saved = useRef(null)
  const timer = useRef()
  const chain = useRef(Promise.resolve())

  function flush() {
    clearTimeout(timer.current)
    chain.current = chain.current.then(async () => {
      const now = latest.current
      if (now.key == null || now.key === saved.current) return
      saved.current = now.key
      await now.save()
    }).catch((e) => {
      saved.current = '' // try again on the next change
      latest.current.onError?.(e)
    })
    return chain.current
  }

  useEffect(() => { latest.current = { key, save, onError } })
  useEffect(() => {
    if (key == null) return
    if (saved.current === null) saved.current = key // what was just loaded
    else if (key !== saved.current) timer.current = setTimeout(flush, 600)
    return () => clearTimeout(timer.current)
  }, [key])
  useEffect(() => () => { flush() }, [])

  const cancel = () => { clearTimeout(timer.current); latest.current = {} }
  return { flush, cancel }
}
