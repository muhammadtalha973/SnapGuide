import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { validateEmail, validatePassword } from '../utils/validateAuth'
import { navigateAfterAuth, signupUrl } from '../utils/afterAuthNavigate'

function safeNextPath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get('next'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return
    navigateAfterAuth(navigate, nextPath)
  }, [isAuthenticated, navigate, nextPath])

  if (isAuthenticated) return null

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }
    setErrors(nextErrors)
    setFormError('')

    if (nextErrors.email || nextErrors.password) return

    setBusy(true)
    try {
      await login({ email, password })
      navigateAfterAuth(navigate, nextPath)
    } catch (error) {
      setFormError(error.message || 'Could not log in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in"
      subtitle="Log in to generate your free guide or open the one saved to your account."
      panelTitle="Pick up where you left off."
      panelText="Each account includes one free guide, saved in My Guides."
      highlights={['One free guide per account', 'Saved in My Guides', 'Download as PNG']}
      footer={
        <p className="text-center text-sm text-muted">
          New to SnapGuide?{' '}
          <Link
            to={signupUrl(nextPath)}
            className="font-semibold text-brand transition-colors hover:text-brand-dark"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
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
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={setPassword}
        />

        {formError ? (
          <p role="alert" className="rounded-2xl bg-[#fdecea] px-3 py-2.5 text-sm font-medium text-coral">
            {formError}
          </p>
        ) : null}

        <Button type="submit" icon={LogIn} className="mt-2 w-full justify-center" size="lg" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthShell>
  )
}
