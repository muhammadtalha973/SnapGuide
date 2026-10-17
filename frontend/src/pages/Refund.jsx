export default function Refund() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Refund Policy</h1>
      <p className="mt-4 leading-7 text-muted">
        Payments are processed by Paddle. If you are entitled to a refund under Paddle’s
        buyer terms or applicable consumer law, request it through Paddle or from the
        contact page on this site.
      </p>
      <p className="mt-4 leading-7 text-muted">
        We generally refund a first-time paid subscription within 14 days of the charge
        if you have not used the paid generation quota in a way that makes a refund
        unreasonable. After that window, unused time in a billing period is not
        refunded, but you can cancel so you are not charged again.
      </p>
      <p className="mt-4 leading-7 text-muted">
        Canceling stops renewal at period end. You keep the paid plan until then, then
        the account returns to Free.
      </p>
    </div>
  )
}
