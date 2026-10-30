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

export default function GuideStepCard({
  step,
  compact = false,
  originalIllustration = false,
  onOpen,
}) {
  const frameClass = compact
    ? 'aspect-[4/3] w-full overflow-hidden'
    : 'aspect-[4/3] w-full overflow-hidden sm:aspect-[5/4]'

  if (originalIllustration) {
    return (
      <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-paper">
        <h3 className="px-4 pt-3 text-sm font-extrabold leading-5 text-ink sm:text-[15px]">
          <span className="text-brand">Step {step.number}.</span> {step.title}
        </h3>
        <button
          type="button"
          className="mt-2 flex h-40 w-full cursor-zoom-in items-center justify-center bg-white px-2 pb-2 sm:h-44"
          onClick={() => onOpen?.(step)}
          aria-haspopup="dialog"
          aria-label={`Zoom step ${step.number} image: ${step.title}`}
        >
          <SafeImage
            src={step.image}
            alt={step.imageAlt || step.title}
            className="max-h-full max-w-full object-contain"
          />
        </button>
      </article>
    )
  }

  return (
    <article className="flex h-full min-w-0 flex-col">
      <button
        type="button"
        className="group min-w-0 cursor-pointer rounded-xl text-left sm:rounded-2xl"
        onClick={() => onOpen?.(step)}
        aria-haspopup="dialog"
        aria-label={`View step ${step.number}: ${step.title}`}
      >
        <div
          className={`relative rounded-xl bg-white transition-shadow duration-150 group-hover:shadow-md sm:rounded-2xl ${frameClass}`}
        >
          <SafeImage src={step.image} alt="" className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white shadow-sm sm:left-2.5 sm:top-2.5 sm:h-7 sm:w-7 sm:text-xs">
            {step.number}
          </span>
          {(step.callouts || []).map((callout, index) => (
            <span
              key={`${step.number}-${index}`}
              className="absolute z-10 max-sm:scale-75"
              style={{ left: callout.x, top: callout.y }}
            >
              <Arrow rotate={callout.rotate || 0} />
            </span>
          ))}
        </div>
        <p className={`mt-1.5 text-ink ${compact ? 'text-[11px] font-semibold leading-4' : 'text-sm font-semibold'}`}>
          {step.title}
        </p>
        {step.instruction ? (
          <p className={`mt-0.5 text-muted ${compact ? 'text-[10px] leading-4' : 'text-xs leading-5 sm:text-sm sm:leading-6'}`}>
            {step.instruction}
          </p>
        ) : null}
      </button>
    </article>
  )
}
