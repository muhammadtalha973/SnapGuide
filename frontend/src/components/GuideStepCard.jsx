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
      <article className="flex h-full min-w-0 flex-col">
        <button
          type="button"
          className="group grid min-h-[220px] w-full cursor-pointer grid-cols-1 overflow-hidden rounded-xl border border-line bg-white text-left transition-shadow duration-150 hover:shadow-md sm:min-h-[280px] sm:grid-cols-[minmax(12rem,0.4fr)_1fr] sm:rounded-2xl"
          onClick={() => onOpen?.(step)}
          aria-haspopup="dialog"
          aria-label={`View step ${step.number}: ${step.title}`}
        >
          <div className="flex flex-col justify-center px-4 py-4 sm:px-5 sm:py-5">
            <p className="text-xs font-extrabold uppercase tracking-wide text-brand">
              Step {step.number}
            </p>
            <h3 className="mt-2 break-words text-base font-extrabold leading-6 text-ink sm:text-lg sm:leading-7">
              {step.title}
            </h3>
            <p className="mt-2 break-words text-sm leading-6 text-muted">{step.instruction}</p>
            {step.warning ? (
              <p className="mt-2 break-words text-xs font-semibold leading-5 text-coral">{step.warning}</p>
            ) : null}
          </div>
          <div className="relative min-h-[200px] overflow-hidden bg-white sm:min-h-full">
            <SafeImage
              src={step.image}
              alt=""
              className="absolute inset-y-0 right-0 h-full w-[175%] max-w-none object-cover object-right"
            />
          </div>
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
