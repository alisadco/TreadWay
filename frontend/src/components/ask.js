let count = 0

/**
 * Asks a yes-or-no question in the app's own window, then calls onYes or onNo.
 * The browser's confirm() can be switched off by the visitor, and then answers no without showing anything.
 */
export default function ask(message, yesLabel, onYes, onNo) {
  const box = document.createElement('dialog')
  const text = document.createElement('p')
  const buttons = document.createElement('div')
  box.className = 'window ask'
  box.setAttribute('role', 'alertdialog')
  text.id = `question-${++count}`
  text.textContent = message
  box.setAttribute('aria-labelledby', text.id)

  let answered = false
  const answer = (action) => {
    if (answered) return
    answered = true
    box.close?.() // gives the focus back to the button that asked
    box.remove()
    action?.()
  }
  const button = (label, className, action) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.className = className
    b.addEventListener('click', () => answer(action))
    return b
  }
  buttons.append(button('Cancel', '', onNo), button(yesLabel, 'btn-danger', onYes))
  box.append(text, buttons)
  box.addEventListener('close', () => answer(onNo)) // Esc
  document.body.append(box)
  box.showModal()
}
