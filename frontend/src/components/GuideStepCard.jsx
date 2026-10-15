import SafeImage from './SafeImage.jsx'

function Arrow({ rotate }) {
  return (
    <svg
      viewBox="0 0 24 36"
      className="h-6 w-4 drop-shadow-sm sm:h-8 sm:w-5"
      style={{ transform: `rotate(${rotate}deg)` }}
      aria-hidden="true"
    >
      <path
        d="M12 2v24M5 18l7 14 7-14"
        fill="none"
        stroke="#E24A3B"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function GuideStepCard({ step, compact = false }) {
  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-xl bg-[#f3e6d4] sm:rounded-2xl">
        <SafeImage
          src={step.image}
          alt={step.imageAlt}
          className={
            compact
              ? 'aspect-[4/3] w-full object-cover'
              : 'aspect-[4/3] w-full object-cover sm:aspect-[5/4]'
          }
        />
        <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white shadow-sm sm:left-2.5 sm:top-2.5 sm:h-7 sm:w-7 sm:text-xs">
          {step.number}
        </span>
        {(step.callouts || []).map((callout, index) => (
          <span
            key={`${step.number}-${index}`}
            className="absolute max-sm:scale-75"
            style={{ left: callout.x, top: callout.y }}
          >
            <Arrow rotate={callout.rotate || 0} />
          </span>
        ))}
      </div>
      <h3 className={`mt-2.5 font-bold text-ink sm:mt-3 ${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'}`}>
        {step.title}
      </h3>
      <p className={`mt-1 text-muted ${compact ? 'text-[11px] leading-4 sm:leading-5' : 'text-sm leading-5 sm:leading-6'}`}>
        {step.instruction}
      </p>
      {step.warning ? (
        <p className="mt-2 text-[11px] font-semibold text-coral">{step.warning}</p>
      ) : null}
    </article>
  )
}
