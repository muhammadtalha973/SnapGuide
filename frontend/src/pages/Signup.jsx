import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import {
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
} from '../utils/validateAuth'

export default function Signup() {
  const { signup, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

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
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(error.message || 'Could not create your account. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create an account"
      subtitle="Join SnapGuide and turn one photo into a clear assembly guide."
      panelTitle="Turn a photo into an assembly guide."
      panelText="Create a free demo account to try the SnapGuide workflow. No server is connected yet."
      highlights={['Save your session in this browser', 'Follow numbered visual steps', 'Export a print-ready PNG or PDF']}
      footer={
        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand transition-colors hover:text-brand-dark">
            Log in
          </Link>
        </p>
      }
    >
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
          {busy ? 'Creating account…' : 'Sign up'}
        </Button>
      </form>
    </AuthShell>
  )
}
