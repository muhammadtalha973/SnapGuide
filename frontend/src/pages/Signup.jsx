import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import SignupForm from '../components/SignupForm.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { loginUrl, navigateAfterAuth } from '../utils/afterAuthNavigate'

function safeNextPath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export default function Signup() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get('next'))

  useEffect(() => {
    if (!isAuthenticated) return
    navigateAfterAuth(navigate, nextPath)
  }, [isAuthenticated, navigate, nextPath])

  if (isAuthenticated) return null

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create an account"
      subtitle="Create an account to generate your free guide. Each account includes one guide, saved in My Guides."
      panelTitle="Generate your free assembly guide."
      panelText="Sign up first, then generation starts and the guide is saved to your account. Each person gets one free guide."
      highlights={['One free guide per account', 'Saved in My Guides', 'Download as PNG']}
      footer={
        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link
            to={loginUrl(nextPath)}
            className="font-semibold text-brand transition-colors hover:text-brand-dark"
          >
            Log in
          </Link>
        </p>
      }
    >
      <SignupForm onSuccess={() => navigateAfterAuth(navigate, nextPath)} />
    </AuthShell>
  )
}
