import { useState } from 'react'
import { FileDown, ImageDown } from 'lucide-react'
import Button from './Button.jsx'
import { exportGuidePng } from '../utils/exportPng'
import { exportGuidePdf } from '../utils/exportPdf'

export default function DownloadButtons({ targetRef }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function runExport(kind) {
    setError('')
    setBusy(kind)
    try {
      const node = targetRef.current
      if (kind === 'png') {
        await exportGuidePng(node)
      } else {
        await exportGuidePdf(node)
      }
    } catch (exportError) {
      setError(exportError.message || 'Export failed. Please try again.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          className="w-full sm:w-auto"
          onClick={() => runExport('png')}
          disabled={Boolean(busy)}
          aria-label="Download assembly guide as PNG"
        >
          <ImageDown size={18} aria-hidden="true" />
          {busy === 'png' ? 'Preparing PNG…' : 'Download PNG'}
        </Button>
        <Button
          className="w-full sm:w-auto"
          variant="secondary"
          onClick={() => runExport('pdf')}
          disabled={Boolean(busy)}
          aria-label="Download assembly guide as PDF"
        >
          <FileDown size={18} aria-hidden="true" />
          {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-coral">
          {error}
        </p>
      ) : null}
    </div>
  )
}
