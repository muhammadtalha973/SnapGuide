import { useId, useState } from 'react'
import { CloudUpload, ImagePlus, Replace, X } from 'lucide-react'
import { ACCEPTED_TYPES, MAX_SIZE_LABEL, formatFileSize } from '../utils/validateImage'
import SafeImage from './SafeImage.jsx'

export default function ImageUploader({
  file,
  previewUrl,
  error,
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
    <div className="w-full">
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
          'soft-card rounded-[28px] border-2 border-dashed p-6 text-center transition-colors duration-150 sm:p-8',
          dragging ? 'border-brand bg-mint-soft' : 'border-line bg-paper hover:border-brand hover:bg-mint-soft',
        ].join(' ')}
      >
        {previewUrl ? (
          <div className="flex flex-col items-center gap-4">
            <label htmlFor={inputId} className="cursor-pointer">
              <span className="sr-only">Replace selected photo</span>
              <span className="block overflow-hidden rounded-2xl border border-line bg-ivory">
                <SafeImage
                  src={previewUrl}
                  alt={file?.name ? `Preview of ${file.name}` : 'Selected photo preview'}
                  className="h-40 w-full max-w-xs object-cover sm:h-48"
                />
              </span>
            </label>
            <div>
              <p className="text-sm font-semibold text-ink">{file?.name}</p>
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
          <label htmlFor={inputId} className="group flex cursor-pointer flex-col items-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-brand transition-colors duration-150 group-hover:bg-brand group-hover:text-white">
              <CloudUpload size={26} aria-hidden="true" />
            </span>
            <span className="text-base font-bold text-ink">Drag & drop your photo here</span>
            <span className="mt-1 text-sm text-muted">or click to upload</span>
            <span className="mt-3 text-xs text-muted">
              JPG, PNG or WebP · Max {MAX_SIZE_LABEL} · 1 image
            </span>
            <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 group-hover:border-brand group-hover:bg-mint group-hover:text-brand">
              <ImagePlus size={14} aria-hidden="true" />
              Choose a file
            </span>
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
