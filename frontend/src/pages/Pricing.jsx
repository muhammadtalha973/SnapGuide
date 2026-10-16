import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import Button from '../components/Button.jsx'
import { pricingPlans } from '../data/pricingPlans.js'
import { useAuth } from '../hooks/useAuth.js'
import { confirmCheckout } from '../services/api.js'
import { openPaddleCheckout } from '../services/paddleCheckout.js'
import { signupUrl } from '../utils/afterAuthNavigate'

export default function Pricing() {
  const { user, isAuthenticated, ready, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [busyPlan, setBusyPlan] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const startedPlan = useRef('')
  const currentPlan = user?.plan === 'standard' || user?.plan === 'premium' ? user.plan : 'free'

  useEffect(() => {
    const checkout = searchParams.get('checkout')
    const transactionId = searchParams.get('_ptxn')
    if (checkout === 'cancel') {
      setError('Checkout was canceled. Your card was not charged.')
      return undefined
    }
    if (!ready || !isAuthenticated || !transactionId) return undefined

    let cancelled = false
    confirmCheckout(transactionId)
      .then(async (nextUser) => {
        if (cancelled) return
        if (nextUser) await refreshUser()
        setMessage('Payment received. Your plan is now active.')
        setSearchParams({}, { replace: true })
      })
      .catch(async (confirmError) => {
        if (cancelled) return
        if (confirmError.status === 409 || confirmError.code === 'BILLING_INCOMPLETE') {
          setSearchParams({}, { replace: true })
          return
        }
        if (!cancelled) setError(confirmError.message || 'Payment could not be confirmed.')
      })
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, ready, refreshUser, searchParams, setSearchParams, user?.email])

  useEffect(() => {
    if (!ready || !isAuthenticated) return
    const plan = searchParams.get('plan')
    if (plan !== 'standard' && plan !== 'premium') return
    if (startedPlan.current === plan) return
    startedPlan.current = plan
    setBusyPlan(plan)
    openPaddleCheckout({ plan, email: user?.email, userId: user?.id })
      .then(async (nextUser) => {
        if (nextUser) await refreshUser()
        setMessage('Payment received. Your plan is now active.')
      })
      .catch((checkoutError) => {
        setError(checkoutError.message || 'Checkout could not be started.')
      })
      .finally(() => {
        setBusyPlan('')
      })
  }, [ready, isAuthenticated, searchParams, refreshUser, user?.email, user?.id])

  async function choosePlan(planId) {
    if (planId === 'free' || planId === currentPlan) return
    setError('')
    setMessage('')
    if (!isAuthenticated) {
      navigate(signupUrl(`/pricing?plan=${planId}`))
      return
    }
    setBusyPlan(planId)
    try {
      const nextUser = await openPaddleCheckout({
        plan: planId,
        email: user?.email,
        userId: user?.id,
      })
      if (nextUser) await refreshUser()
      setMessage('Payment received. Your plan is now active.')
    } catch (checkoutError) {
      setError(checkoutError.message || 'Checkout could not be started.')
    } finally {
      setBusyPlan('')
    }
  }

  return (
    <div className="hero-glow">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
        <p className="text-center text-sm font-semibold text-brand">Pricing</p>
        <h1 className="mt-2 text-center text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          You used your free guide
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-6 text-muted sm:text-base">
          Pay with Paddle. Standard and Premium add more guides each month and PDF export.
        </p>

        {message ? (
          <p className="mx-auto mt-6 max-w-xl rounded-2xl bg-mint px-4 py-3 text-center text-sm font-medium text-brand">
            {message}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mx-auto mt-6 max-w-xl text-center text-sm font-medium text-coral">
            {error}
          </p>
        ) : null}

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {pricingPlans.map((plan) => {
            const isCurrent = plan.id === currentPlan
            return (
              <article
                key={plan.id}
                className={`soft-card flex flex-col rounded-[28px] p-6 sm:p-7 ${
                  plan.featured ? 'ring-2 ring-brand' : ''
                }`}
              >
                {plan.featured ? (
                  <p className="text-xs font-bold uppercase tracking-wide text-brand">Most popular</p>
                ) : (
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">{plan.name}</p>
                )}
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">{plan.name}</h2>
                <p className="mt-1 text-sm text-muted">{plan.description}</p>
                <p className="mt-5 text-4xl font-extrabold tracking-tight text-ink">
                  {plan.price}
                  {plan.period ? (
                    <span className="text-base font-semibold text-muted">{plan.period}</span>
                  ) : null}
                </p>
                <ul className="mt-6 flex flex-col gap-2.5">
                  {plan.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm font-semibold text-ink">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint text-brand">
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  {isCurrent ? (
                    <Button variant="outline" className="w-full justify-center" disabled>
                      Your current plan
                    </Button>
                  ) : (
                    <Button
                      className="w-full justify-center"
                      disabled={Boolean(busyPlan)}
                      onClick={() => choosePlan(plan.id)}
                    >
                      {busyPlan === plan.id ? 'Opening checkout…' : plan.cta}
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
