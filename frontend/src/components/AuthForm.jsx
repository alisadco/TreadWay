import { useState } from 'react'
import Icon from './Icon'
import { Field } from './fields'
import useErrors from './useErrors'
import { firstError, loginErrors, registerErrors } from './validate'

export default function AuthForm({ mode = 'login', error = '', busy = false, onSubmit, onSwitchMode }) {
  const [values, setValues] = useState({ fullName: '', email: '', password: '' })
  const registering = mode === 'register'
  const action = registering ? 'Create account' : 'Log in'

  const errors = registering ? registerErrors(values) : loginErrors(values)
  const shown = useErrors(errors)

  const field = (name, label, type, extra) => (
    <Field label={label} type={type} value={values[name]} set={(v) => setValues({ ...values, [name]: v })}
      {...shown.field(name)} {...extra} />
  )

  function submit(e) {
    e.preventDefault()
    if (firstError(errors)) return shown.showAll()
    onSubmit(values)
  }

  return (
    <main className="welcome">
    <h1><Icon name="tire" />TreadBay</h1>
    <form className="box auth" noValidate onSubmit={submit}>
      <h2>{registering ? 'Set up your account' : 'Welcome back'}</h2>
      {registering && field('fullName', 'Full name', 'text', { autoComplete: 'name', maxLength: 120 })}
      {field('email', 'Email', 'email', { autoComplete: 'email' })}
      {field('password', 'Password', 'password', registering
        ? { autoComplete: 'new-password', maxLength: 72 }
        : { autoComplete: 'current-password' })}
      {error && <p role="alert">{error}</p>}
      <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : action}</button>
      <button type="button" className="link" onClick={() => { shown.hideAll(); onSwitchMode() }}>
        {registering ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
    </main>
  )
}
