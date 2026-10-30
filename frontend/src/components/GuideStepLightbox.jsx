import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import SafeImage from './SafeImage.jsx'

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.5

function clampZoom(value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 10) / 10))
}

export default function GuideStepLightbox({ step, onClose }) {
  const closeRef = useRef(null)
  const stageRef = useRef(null)
  const dragRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [step.image, step.number])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKey(event) {
      if (event.key === 'Escape') onClose()
      if (event.key === '+' || event.key === '=') setZoom((value) => clampZoom(value + ZOOM_STEP))
      if (event.key === '-' || event.key === '_') {
        setZoom((value) => {
          const next = clampZoom(value - ZOOM_STEP)
          if (next <= 1) setPan({ x: 0, y: 0 })
          return next
        })
      }
      if (event.key === '0') {
        setZoom(1)
        setPan({ x: 0, y: 0 })
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  useEffect(() => {
    const node = stageRef.current
    if (!node) return undefined

    function onWheel(event) {
      event.preventDefault()
      const dir = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
      setZoom((value) => {
        const next = clampZoom(value + dir)
        if (next <= 1) setPan({ x: 0, y: 0 })
        return next
      })
    }

    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [])

  function zoomIn() {
    setZoom((value) => clampZoom(value + ZOOM_STEP))
  }

  function zoomOut() {
    setZoom((value) => {
      const next = clampZoom(value - ZOOM_STEP)
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }

  function resetZoom() {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  function onPointerDown(event) {
    if (event.button !== 0 || zoom <= 1) return
    dragRef.current = {
      startX: event.clientX - pan.x,
      startY: event.clientY - pan.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event) {
    if (!dragRef.current) return
    setPan({
      x: event.clientX - dragRef.current.startX,
      y: event.clientY - dragRef.current.startY,
    })
  }

  function onPointerUp(event) {
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function onDoubleClick() {
    if (zoom > 1) {
      resetZoom()
      return
    }
    setZoom(2)
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-[80] flex flex-col bg-[#14343c]">
      <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-3 sm:px-5">
        <p className="text-sm font-bold text-white">Step {step.number}</p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-40"
            aria-label="Zoom out"
            disabled={zoom <= MIN_ZOOM}
            onClick={zoomOut}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <span className="min-w-12 text-center text-sm font-bold tabular-nums text-white">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-40"
            aria-label="Zoom in"
            disabled={zoom >= MAX_ZOOM}
            onClick={zoomIn}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-40"
            aria-label="Reset zoom"
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            onClick={resetZoom}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button
            ref={closeRef}
            type="button"
            className="ml-1 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-ink transition-colors hover:bg-mint hover:text-brand"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`step-dialog-title-${step.number}`}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{ cursor: zoom > 1 ? 'grab' : 'default' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        <div
          className="flex h-full w-full items-center justify-center p-3 sm:p-6"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <SafeImage
            src={step.image}
            alt={step.imageAlt || step.title}
            className="pointer-events-none h-auto w-auto max-h-[calc(100vh-10.5rem)] max-w-full object-contain select-none"
          />
        </div>
      </div>

      <div className="shrink-0 border-t border-white/10 bg-[#14343c] px-4 py-3 sm:px-6">
        <h2
          id={`step-dialog-title-${step.number}`}
          className="text-base font-extrabold text-white sm:text-lg"
        >
          Step {step.number}. {step.title}
        </h2>
      </div>
    </div>,
    document.body,
  )
}
