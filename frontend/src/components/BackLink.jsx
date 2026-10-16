import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function BackLink({ to = '/', label = 'Back' }) {
  const navigate = useNavigate()

  function handleBack() {
    const index = window.history.state?.idx
    if (typeof index === 'number' && index > 0) {
      navigate(-1)
      return
    }
    navigate(to)
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper py-1 pl-1 pr-3.5 text-sm font-bold text-ink shadow-[0_8px_18px_-14px_rgb(20_52_60_/_0.45)] transition-colors duration-150 hover:border-brand hover:bg-mint-soft hover:text-brand"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-brand transition-colors duration-150 group-hover:bg-brand group-hover:text-white">
        <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />
      </span>
      {label}
    </button>
  )
}
