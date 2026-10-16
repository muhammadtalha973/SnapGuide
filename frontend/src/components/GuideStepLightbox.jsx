import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import SafeImage from './SafeImage.jsx'

export default function GuideStepLightbox({ step, originalIllustration = false, onClose }) {
  const closeRef = useRef(null)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-[#14343c]/55"
        aria-label="Close step view"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`step-dialog-title-${step.number}`}
        className="relative z-10 flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-paper shadow-[0_24px_50px_-20px_rgb(20_52_60_/_0.55)] sm:rounded-[28px]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <p className="text-sm font-bold text-brand">Step {step.number}</p>
          <button
            ref={closeRef}
            type="button"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors duration-150 hover:bg-mint hover:text-brand"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="grid min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(16rem,0.38fr)_1fr]">
          <div className="border-b border-line px-5 py-5 lg:border-b-0 lg:border-r">
            <h2
              id={`step-dialog-title-${step.number}`}
              className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl"
            >
              {step.title}
            </h2>
            <p className="mt-3 text-base leading-7 text-muted">{step.instruction}</p>
            {step.warning ? (
              <p className="mt-3 text-sm font-semibold leading-6 text-coral">{step.warning}</p>
            ) : null}
          </div>
          <div className="relative min-h-[240px] bg-white p-4 lg:min-h-[420px]">
            <SafeImage
              src={step.image}
              alt={step.imageAlt}
              className={
                originalIllustration
                  ? 'absolute inset-y-4 right-4 h-[calc(100%-2rem)] w-[85%] max-w-none object-contain object-right'
                  : 'mx-auto max-h-[70vh] w-full object-contain'
              }
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
