export default function PartsList({ parts, compact = false }) {
  return (
    <section className="flex h-full flex-col rounded-xl bg-mint-soft p-3 sm:rounded-2xl sm:p-3.5">
      <h3 className={`font-bold text-ink ${compact ? 'text-sm' : 'text-sm sm:text-[15px]'}`}>Parts list</h3>
      <ul className="mt-3 space-y-2">
        {parts.map((part) => (
          <li key={part.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              {part.name}
            </span>
            <span className="font-semibold text-muted">×{part.quantity}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
