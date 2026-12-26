let count = 0

// Browser pop-ups (alert, confirm) can be switched off by the visitor, and then nothing is shown.
// These use the app's own window instead. The lint rule no-alert keeps the browser's out.

/** Asks a yes-or-no question, then calls onYes or onNo. */
export default function ask(message, yesLabel, onYes, onNo) {
  show(message, [['Cancel', '', onNo], [yesLabel, 'btn-danger', onYes]], onNo)
}

/** Tells the user something they have to know before going on. */
export function tell(message) {
  show(message, [['OK', 'btn-primary']])
}

function show(message, choices, onEsc) {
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
  for (const [label, className, action] of choices) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.className = className
    button.addEventListener('click', () => answer(action))
    buttons.append(button)
  }
  box.append(text, buttons)
  box.addEventListener('close', () => answer(onEsc)) // Esc
  document.body.append(box)
  box.showModal()
}
