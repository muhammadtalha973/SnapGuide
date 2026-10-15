import { useState } from 'react'
import { FileDown, ImageDown, RotateCcw } from 'lucide-react'
import Button from './Button.jsx'
import { downloadGuideExport } from '../services/api.js'
import { exportGuidePng } from '../utils/exportPng'
import { exportGuidePdf } from '../utils/exportPdf'

export default function GuideActions({ targetRef, onGenerateAnother, guideId }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function runExport(kind) {
    setError('')
    setBusy(kind)
    try {
      if (guideId) {
        await downloadGuideExport(guideId, kind)
        return
      }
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
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          icon={ImageDown}
          disabled={Boolean(busy)}
          onClick={() => runExport('png')}
          aria-label="Download assembly guide as PNG"
        >
          {busy === 'png' ? 'Preparing PNG…' : 'Download PNG'}
        </Button>
        <Button
          variant="outline"
          icon={FileDown}
          disabled={Boolean(busy)}
          onClick={() => runExport('pdf')}
          aria-label="Download assembly guide as PDF"
        >
          {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
        </Button>
        <Button
          variant="mint"
          icon={RotateCcw}
          disabled={Boolean(busy)}
          onClick={onGenerateAnother}
          aria-label="Generate another assembly guide"
        >
          Generate another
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
