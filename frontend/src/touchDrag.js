const HOLD = 350 // ms a finger rests on something before it lifts; a quicker swipe still scrolls
const SLACK = 8 // px a resting finger may wobble
const EDGE = 56 // px from the side of a scrolling area where dragging scrolls it
const SPEED = 14 // px per frame, at the very edge

/**
 * Lets a finger drag anything marked draggable. Browsers' own drag and drop is made for a mouse, so this
 * turns press, hold and move into the same dragstart, dragover, drop and dragend events a mouse causes.
 * Returns a function that switches it off.
 */
export default function touchDrag(doc = document) {
  let drag = null // { item, x, y, timer }, and once lifted also { data, ghost, over, frame }

  function send(type, target, relatedTarget = null) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: drag.x, clientY: drag.y, relatedTarget })
    Object.defineProperty(event, 'dataTransfer', { value: drag.data })
    return target.dispatchEvent(event) // false when a handler prevented it
  }

  function start(e) {
    if (e.touches.length > 1) return finish(false)
    const item = e.target.closest('[draggable="true"]')
    if (!item || e.target.closest('a, button, input, select, textarea, label')) return
    const { clientX: x, clientY: y } = e.touches[0]
    item.draggable = false // keeps the browser's own long-press drag from starting as well
    drag = { item, x, y, timer: setTimeout(lift, HOLD) }
  }

  function lift() {
    const values = {}
    drag.data = { setData: (type, value) => { values[type] = String(value) }, getData: (type) => values[type] ?? '' }
    if (!send('dragstart', drag.item)) return finish(false)
    const box = drag.item.getBoundingClientRect()
    // a copy that follows the finger, inside a copy of its list so it keeps its looks
    drag.ghost = drag.item.parentElement.cloneNode(false)
    drag.ghost.removeAttribute('id')
    drag.ghost.classList.add('touch-ghost')
    drag.ghost.setAttribute('aria-hidden', 'true')
    drag.ghost.append(drag.item.cloneNode(true))
    Object.assign(drag.ghost.style, { left: `${box.left - drag.x}px`, top: `${box.top - drag.y}px`, width: `${box.width}px` })
    doc.body.append(drag.ghost)
    drag.item.dataset.lifted = ''
    doc.documentElement.classList.add('touch-dragging')
    navigator.vibrate?.(15)
    follow()
  }

  // runs every frame, because the page can scroll under a finger that stays still
  function follow() {
    drag.ghost.style.transform = `translate(${drag.x}px, ${drag.y}px)`
    const over = doc.elementFromPoint(drag.x, drag.y)
    if (drag.over && drag.over !== over) send('dragleave', drag.over, over)
    drag.over = over
    if (over) {
      send('dragover', over)
      scrollNear(over)
    }
    drag.frame = requestAnimationFrame(follow)
  }

  function scrollNear(element) {
    // from -SPEED at the start of an area to SPEED at its end, and 0 away from the edges
    const push = (at, from, to) => {
      const near = Math.min(EDGE, (to - from) / 4)
      if (at < from + near) return -SPEED * Math.min(1, (from + near - at) / near)
      if (at > to - near) return SPEED * Math.min(1, (at - to + near) / near)
      return 0
    }
    for (let area = element; area && area !== doc.body; area = area.parentElement) {
      const wide = area.scrollWidth > area.clientWidth
      const tall = area.scrollHeight > area.clientHeight
      if (!wide && !tall) continue
      const { overflowX, overflowY } = getComputedStyle(area)
      const box = area.getBoundingClientRect()
      if (wide && /auto|scroll/.test(overflowX)) area.scrollLeft += push(drag.x, box.left, box.right)
      if (tall && /auto|scroll/.test(overflowY)) area.scrollTop += push(drag.y, box.top, box.bottom)
    }
  }

  function move(e) {
    if (!drag) return
    const { clientX: x, clientY: y } = e.touches[0]
    if (drag.ghost) {
      e.preventDefault() // the finger moves the card, not the page
      drag.x = x
      drag.y = y
    } else if (Math.hypot(x - drag.x, y - drag.y) > SLACK) {
      finish(false) // a swipe
    }
  }

  function end(e) {
    if (drag?.ghost) e.preventDefault() // letting go is not a tap
    finish(true)
  }

  function finish(dropped) {
    if (!drag) return
    clearTimeout(drag.timer)
    cancelAnimationFrame(drag.frame)
    drag.item.draggable = true
    if (drag.ghost) {
      drag.ghost.remove()
      delete drag.item.dataset.lifted
      doc.documentElement.classList.remove('touch-dragging')
      const target = dropped && doc.elementFromPoint(drag.x, drag.y)
      if (target) send('drop', target)
      else if (drag.over) send('dragleave', drag.over)
      send('dragend', drag.item)
    }
    drag = null
  }

  const cancel = () => finish(false)
  const noMenu = (e) => { if (drag?.ghost) e.preventDefault() } // Android opens a menu on a long press
  const listeners = [['touchstart', start, { passive: true }], ['touchmove', move, { passive: false }],
    ['touchend', end, { passive: false }], ['touchcancel', cancel], ['contextmenu', noMenu]]
  for (const [type, listener, options] of listeners) doc.addEventListener(type, listener, options)
  return () => {
    cancel()
    for (const [type, listener] of listeners) doc.removeEventListener(type, listener)
  }
}
