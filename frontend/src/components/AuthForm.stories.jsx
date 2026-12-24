import { fn } from 'storybook/test'
import AuthForm from './AuthForm'

export default {
  title: 'Auth/AuthForm',
  component: AuthForm,
  args: { onSubmit: fn(), onSwitchMode: fn() },
}

export const Login = { args: { mode: 'login' } }
export const Register = { args: { mode: 'register' } }
export const WrongPassword = { args: { error: 'Wrong email or password.' } }
export const Busy = { args: { busy: true } }
