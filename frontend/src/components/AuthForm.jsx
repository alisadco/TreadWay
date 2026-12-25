import { useState } from 'react'
import './AuthForm.css'

export default function AuthForm({ mode = 'login', error = '', busy = false, onSubmit, onSwitchMode }) {
  const [values, setValues] = useState({ fullName: '', email: '', password: '' })
  const registering = mode === 'register'
  const action = registering ? 'Create account' : 'Log in'

  const field = (name, label, type, extra) => (
    <label>
      {label}
      <input
        type={type}
        value={values[name]}
        onChange={(e) => setValues({ ...values, [name]: e.target.value })}
        required
        {...extra}
      />
    </label>
  )

  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onSubmit(values) }}>
      <h1>TreadBay</h1>
      {registering && field('fullName', 'Full name', 'text', { autoComplete: 'name', maxLength: 120 })}
      {field('email', 'Email', 'email', { autoComplete: 'email' })}
      {field('password', 'Password', 'password', registering
        ? { autoComplete: 'new-password', minLength: 8, maxLength: 72 }
        : { autoComplete: 'current-password' })}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : action}</button>
      <button type="button" className="link" onClick={onSwitchMode}>
        {registering ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  )
}
