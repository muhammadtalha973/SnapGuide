export default function Contact() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Contact</h1>
      <p className="mt-4 leading-7 text-muted">
        Questions about SnapGuide, billing, or a refund? Email{' '}
        <a className="font-semibold text-brand" href="mailto:hello@getsnapguide.com">
          hello@getsnapguide.com
        </a>
        .
      </p>
    </div>
  )
}
