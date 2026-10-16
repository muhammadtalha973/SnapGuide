import { useId, useState } from 'react'
import { CloudUpload, ImagePlus, Replace, X } from 'lucide-react'
import { ACCEPTED_TYPES, MAX_SIZE_LABEL, formatFileSize } from '../utils/validateImage'
import SafeImage from './SafeImage.jsx'

export default function ImageUploader({
  file,
  previewUrl,
  error,
  step,
  title,
  hint = 'Drag & drop your photo here',
  emptyDetail = `JPG, PNG or WebP · Max ${MAX_SIZE_LABEL} · 1 image`,
  compact = false,
  onSelectList,
  onRemove,
  footer,
}) {
  const inputId = useId()
  const errorId = useId()
  const [dragging, setDragging] = useState(false)

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    onSelectList(event.dataTransfer.files)
  }

  return (
    <div className="flex h-full w-full min-w-0 flex-col">
      <input
        id={inputId}
        type="file"
        className="sr-only"
        accept={[...ACCEPTED_TYPES, '.jpg', '.jpeg', '.png', '.webp'].join(',')}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          onSelectList(event.target.files)
          event.target.value = ''
        }}
      />

      <div
        onDragEnter={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={[
          `soft-card flex h-full min-h-[280px] min-w-0 flex-col overflow-hidden rounded-[28px] border-2 border-dashed text-center transition-colors duration-150 ${compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8'}`,
          dragging ? 'border-brand bg-mint-soft' : 'border-line bg-paper hover:border-brand hover:bg-mint-soft',
        ].join(' ')}
      >
        {previewUrl ? (
          <div className="flex w-full min-w-0 flex-col items-center gap-4">
            {step || title ? (
              <div className="w-full min-w-0 px-1 text-center">
                {step ? (
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Step {step}</p>
                ) : null}
                {title ? (
                  <p className="mt-1 break-words text-[15px] font-extrabold tracking-tight text-ink">{title}</p>
                ) : null}
              </div>
            ) : null}
            <label htmlFor={inputId} className="w-full min-w-0 max-w-full cursor-pointer">
              <span className="sr-only">Replace selected photo</span>
              <span className="block w-full overflow-hidden rounded-2xl border border-line bg-ivory">
                <SafeImage
                  src={previewUrl}
                  alt={file?.name ? `Preview of ${file.name}` : 'Selected photo preview'}
                  className={compact ? 'h-32 w-full object-cover' : 'h-40 w-full object-cover sm:h-48'}
                />
              </span>
            </label>
            <div className="w-full min-w-0 px-1">
              <p className="truncate text-sm font-semibold text-ink" title={file?.name}>
                {file?.name}
              </p>
              <p className="mt-1 text-xs text-muted">{formatFileSize(file?.size)}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-xs font-semibold text-brand transition-colors duration-150 hover:bg-brand hover:text-white"
              >
                <Replace size={14} aria-hidden="true" />
                Replace photo
              </label>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-line hover:text-ink"
                onClick={onRemove}
              >
                <X size={14} aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label htmlFor={inputId} className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-mint text-brand transition-colors duration-150 group-hover:bg-brand group-hover:text-white">
              <CloudUpload size={26} aria-hidden="true" />
            </span>
            {step ? (
              <span className="mt-4 w-full px-1 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                Step {step}
              </span>
            ) : null}
            {title ? (
              <span className="mt-1.5 w-full break-words px-1 text-center text-[17px] font-extrabold tracking-tight text-ink">
                {title}
              </span>
            ) : null}
            <span className="mt-2 w-full break-words px-1 text-center text-sm font-medium leading-5 text-muted">
              {hint}
            </span>
            <div className="mt-auto flex w-full min-w-0 flex-col items-center gap-4 pt-6">
              <span className="w-full px-1 text-center text-[13px] leading-5 text-muted/80">or click to upload</span>
              <span className="w-full break-words px-1 text-center text-[11px] font-semibold tracking-wide text-muted">
                {emptyDetail}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-ivory px-3.5 py-1.5 text-xs font-bold text-ink transition-colors duration-150 group-hover:border-brand group-hover:bg-mint group-hover:text-brand">
                <ImagePlus size={14} aria-hidden="true" />
                Choose a file
              </span>
            </div>
          </label>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="mt-3 text-sm font-medium text-coral">
          {error}
        </p>
      ) : null}

      {footer ? <div className="mt-4">{footer}</div> : null}
    </div>
  )
}
