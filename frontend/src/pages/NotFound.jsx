import Button from '../components/Button.jsx'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center sm:px-6">
      <p className="text-sm font-bold text-brand">404</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Page not found</h1>
      <p className="mt-3 text-muted">
        That page doesn’t exist. Head back to SnapGuide and start with a photo instead.
      </p>
      <Button className="mt-8" to="/">
        Return home
      </Button>
    </div>
  )
}
