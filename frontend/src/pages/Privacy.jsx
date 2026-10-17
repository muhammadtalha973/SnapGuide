export default function Privacy() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Privacy</h1>
      <p className="mt-4 leading-7 text-muted">
        When you generate a guide, your two photos (unassembled parts and the assembled
        object) are uploaded to the SnapGuide API so a vision model can analyze them and an
        image model can draft illustrations. Files are stored
        privately and expire after the configured retention period. Do not upload photos
        you do not want processed by those providers. Your email and hashed password are
        stored so you can sign in and see your guides. Billing identifiers from Paddle
        are stored so we can apply your plan.
      </p>
    </div>
  )
}
