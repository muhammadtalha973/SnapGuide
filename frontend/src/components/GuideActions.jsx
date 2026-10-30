import { useState } from 'react'
import { FileDown, ImageDown, RotateCcw, Trash2 } from 'lucide-react'
import Button from './Button.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { deleteGuide, downloadGuideExport } from '../services/api.js'
import { exportGuidePng } from '../utils/exportPng'
import { exportGuidePdf } from '../utils/exportPdf'
import { canExportPdf } from '../utils/guideQuota'

export default function GuideActions({
  targetRef,
  onGenerateAnother,
  onDeleted,
  guideId,
  canGenerateAnother = true,
}) {
  const { user } = useAuth()
  const allowPdf = canExportPdf({ user })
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
      if (kind === 'pdf' && !allowPdf) {
        throw new Error('PDF export is included on Standard and Premium.')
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

  async function runDelete() {
    if (!guideId) return
    if (!window.confirm('Delete this guide? This cannot be undone.')) return
    setError('')
    setBusy('delete')
    try {
      await deleteGuide(guideId)
      onDeleted?.()
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this guide.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
        <Button
          icon={ImageDown}
          disabled={Boolean(busy)}
          onClick={() => runExport('png')}
          aria-label="Download assembly guide as PNG"
        >
          {busy === 'png' ? 'Preparing PNG…' : 'Download PNG'}
        </Button>
        {allowPdf ? (
          <Button
            variant="outline"
            icon={FileDown}
            disabled={Boolean(busy)}
            onClick={() => runExport('pdf')}
            aria-label="Download assembly guide as PDF"
          >
            {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
          </Button>
        ) : null}
        {canGenerateAnother ? (
          <Button
            variant="mint"
            icon={RotateCcw}
            disabled={Boolean(busy)}
            onClick={onGenerateAnother}
            aria-label="Generate another assembly guide"
          >
            Generate another
          </Button>
        ) : (
          <Button variant="mint" to="/pricing" aria-label="See pricing plans">
            See plans
          </Button>
        )}
        {guideId ? (
          <Button
            variant="outline"
            icon={Trash2}
            disabled={Boolean(busy)}
            onClick={runDelete}
            aria-label="Delete this assembly guide"
          >
            {busy === 'delete' ? 'Deleting…' : 'Delete guide'}
          </Button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-coral">
          {error}
        </p>
      ) : null}
    </div>
  )
}
