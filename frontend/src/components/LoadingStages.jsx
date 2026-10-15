import { Check, LoaderCircle } from 'lucide-react'

export default function LoadingStages({ stages, stageIndex, percent }) {
  const active = stages[Math.min(stageIndex, stages.length - 1)]

  return (
    <section className="mx-auto w-full max-w-lg text-center" aria-live="polite" aria-busy="true">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-mint text-brand">
        <LoaderCircle className="animate-spin" size={28} aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Creating your guide</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        These stages are an estimate while the server analyzes your photo and draws the guide.
        That can take several minutes.
      </p>

      <div className="mt-8 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full bg-brand transition-all duration-500"
          style={{ width: `${Math.max(percent, 8)}%` }}
        />
      </div>
      <p className="sr-only">Progress {percent} percent. {active?.label}</p>

      <ul className="mt-8 space-y-3 text-left">
        {stages.map((stage, index) => {
          const done = index < stageIndex
          const current = index === stageIndex
          return (
            <li
              key={stage.id}
              className={[
                'flex items-start gap-3 rounded-2xl border px-4 py-3',
                current ? 'border-brand/30 bg-mint-soft' : 'border-line bg-paper',
              ].join(' ')}
            >
              <span
                className={[
                  'mt-0.5 flex h-6 w-6 items-center justify-center rounded-full',
                  done ? 'bg-brand text-white' : current ? 'bg-mint text-brand' : 'bg-ivory text-muted',
                ].join(' ')}
              >
                {done ? <Check size={14} /> : current ? <LoaderCircle size={14} className="animate-spin" /> : index + 1}
              </span>
              <span>
                <span className={`block text-sm font-bold ${current || done ? 'text-ink' : 'text-muted'}`}>
                  {stage.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted">{stage.detail}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
