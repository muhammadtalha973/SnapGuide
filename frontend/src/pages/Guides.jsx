import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Clock, LogIn, Trash2, UserPlus } from 'lucide-react'
import Button from '../components/Button.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { deleteGuide, listGuides } from '../services/api.js'
import { loginUrl, signupUrl } from '../utils/afterAuthNavigate'

function formatDate(value) {
  if (!value) return 'Saved recently'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Saved recently'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Guides() {
  const { ready, isAuthenticated } = useAuth()
  const [guides, setGuides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState('')

  useEffect(() => {
    if (!ready) return undefined
    if (!isAuthenticated) {
      setGuides([])
      setLoading(false)
      setError('')
      return undefined
    }

    let cancelled = false
    setLoading(true)

    listGuides()
      .then((items) => {
        if (!cancelled) setGuides(items)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load your previous guides.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [ready, isAuthenticated])

  async function handleDelete(event, guide) {
    event.preventDefault()
    event.stopPropagation()
    const name = `${guide.objectName} assembly guide`
    if (!window.confirm(`Delete “${name}”? This cannot be undone.`)) return

    setDeletingId(guide.id)
    setError('')
    try {
      await deleteGuide(guide.id)
      setGuides((items) => items.filter((item) => item.id !== guide.id))
    } catch (err) {
      setError(err.message || 'Could not delete this guide.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">Your library</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Previous guides
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            {isAuthenticated
              ? 'Guides saved to your account stay here until they expire. Open one to review the illustrated steps.'
              : 'Log in to see the guides saved to your account.'}
          </p>
        </div>
        {isAuthenticated ? <Button to="/generate">Generate a guide</Button> : null}
      </div>

      {ready && !isAuthenticated ? (
        <div className="rounded-2xl border border-line bg-paper px-5 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-brand">
            <BookOpen size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-ink">Log in to see your guides</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Previous guides are tied to your account, not this browser.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Button icon={LogIn} to={loginUrl('/guides')}>
              Log in
            </Button>
            <Button variant="outline" icon={UserPlus} to={signupUrl('/guides')}>
              Sign up
            </Button>
          </div>
        </div>
      ) : null}

      {isAuthenticated && loading ? (
        <p className="rounded-2xl border border-line bg-paper px-5 py-8 text-sm text-muted">
          Loading your saved guides…
        </p>
      ) : null}

      {isAuthenticated && error ? (
        <p className="rounded-2xl border border-line bg-paper px-5 py-4 text-sm text-coral">{error}</p>
      ) : null}

      {isAuthenticated && !loading && !error && guides.length === 0 ? (
        <div className="rounded-2xl border border-line bg-paper px-5 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-brand">
            <BookOpen size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-ink">No guides yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Generate a guide from a photo and it will appear here so you can open it again.
          </p>
          <Button className="mt-6" to="/generate">
            Generate your first guide
          </Button>
        </div>
      ) : null}

      {guides.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {guides.map((guide) => (
            <li key={guide.id}>
              <div className="soft-card relative flex h-full overflow-hidden rounded-2xl transition-transform duration-150 hover:-translate-y-0.5">
                <Link to={`/guides/${guide.id}`} className="flex min-w-0 flex-1">
                  {guide.thumbnailUrl ? (
                    <SafeImage
                      src={guide.thumbnailUrl}
                      alt=""
                      className="h-28 w-28 shrink-0 bg-ivory object-contain p-1.5"
                    />
                  ) : (
                    <span className="flex h-28 w-28 shrink-0 items-center justify-center bg-mint-soft text-brand">
                      <BookOpen size={22} aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 p-4 pr-14">
                    <h2 className="truncate font-extrabold text-ink">{guide.objectName} assembly guide</h2>
                    <p className="mt-1 text-sm text-muted">
                      {guide.stepCount} illustrated {guide.stepCount === 1 ? 'step' : 'steps'}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                      <Clock size={13} aria-hidden="true" />
                      {formatDate(guide.createdAt)}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  className="absolute right-3 top-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line bg-ivory text-muted transition-colors duration-150 hover:border-coral hover:bg-coral/10 hover:text-coral disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label={`Delete ${guide.objectName} assembly guide`}
                  disabled={deletingId === guide.id}
                  onClick={(event) => handleDelete(event, guide)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
