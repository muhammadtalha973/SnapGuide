import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import Button from './Button.jsx'
import TextField from './TextField.jsx'
import { useAuth } from '../hooks/useAuth.js'
import {
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
} from '../utils/validateAuth'

export default function SignupForm({ onSuccess, submitLabel = 'Sign up' }) {
  const { signup } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password, { isNew: true }),
      confirm: validatePasswordConfirm(password, confirm),
    }
    setErrors(nextErrors)
    setFormError('')

    if (Object.values(nextErrors).some(Boolean)) return

    setBusy(true)
    try {
      await signup({ name, email, password })
      onSuccess?.()
    } catch (error) {
      setFormError(error.message || 'Could not create your account. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        value={name}
        error={errors.name}
        onChange={setName}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        error={errors.email}
        onChange={setEmail}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        value={password}
        error={errors.password}
        onChange={setPassword}
      />
      <TextField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={confirm}
        error={errors.confirm}
        onChange={setConfirm}
      />

      {formError ? (
        <p role="alert" className="rounded-2xl bg-[#fdecea] px-3 py-2.5 text-sm font-medium text-coral">
          {formError}
        </p>
      ) : null}

      <Button type="submit" icon={UserPlus} className="mt-2 w-full justify-center" size="lg" disabled={busy}>
        {busy ? 'Creating account…' : submitLabel}
      </Button>
    </form>
  )
}
