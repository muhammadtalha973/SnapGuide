export default function PartsList({ parts, compact = false }) {
  return (
    <section
      className={[
        'flex h-full min-h-0 w-full flex-col overflow-hidden rounded-xl border border-[rgb(14_138_99_/_0.12)] bg-mint-soft sm:rounded-2xl',
        compact ? 'p-3 sm:p-3.5' : 'min-h-[180px] p-4 sm:p-5',
      ].join(' ')}
    >
      <h3
        className={`shrink-0 font-extrabold tracking-tight text-ink ${
          compact ? 'text-[13px] sm:text-sm' : 'text-sm sm:text-[15px]'
        }`}
      >
        Parts list
      </h3>
      <ul className="mt-2 flex min-h-0 flex-1 flex-col justify-evenly">
        {parts.map((part) => (
          <li
            key={part.id}
            className={`flex items-center justify-between gap-2 border-b border-[rgb(14_138_99_/_0.1)] last:border-b-0 ${
              compact ? 'py-[3px]' : 'py-1.5'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2 text-ink">
              <span
                className={`shrink-0 rounded-full bg-brand ${compact ? 'h-1.5 w-1.5' : 'h-2 w-2'}`}
                aria-hidden="true"
              />
              <span className={`min-w-0 break-words leading-tight ${compact ? 'text-[12px]' : 'text-sm'}`}>
                {part.name}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full bg-white/90 font-extrabold tabular-nums text-brand ${
                compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
              }`}
            >
              ×{part.quantity}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
