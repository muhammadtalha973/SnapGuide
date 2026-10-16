import ImageUploader from './ImageUploader.jsx'

export default function DualPhotoFields({ upload, footer }) {
  return (
    <div className="w-full min-w-0">
      <div className="grid w-full min-w-0 items-stretch gap-6 sm:grid-cols-2 sm:gap-6">
        <div className="min-w-0">
          <ImageUploader
            compact
            step="1"
            title="Unassembled parts"
            hint="Photo of the parts"
            emptyDetail="Required · JPG, PNG or WebP"
            file={upload.partsFile}
            previewUrl={upload.partsPreviewUrl}
            error={upload.partsError}
            onSelectList={(list) => upload.selectFromList('parts', list)}
            onRemove={() => upload.clearSlot('parts')}
          />
        </div>
        <div className="min-w-0">
          <ImageUploader
            compact
            step="2"
            title="Assembled object"
            hint="Photo of the result"
            emptyDetail="Required · JPG, PNG or WebP"
            file={upload.assembledFile}
            previewUrl={upload.assembledPreviewUrl}
            error={upload.assembledError}
            onSelectList={(list) => upload.selectFromList('assembled', list)}
            onRemove={() => upload.clearSlot('assembled')}
          />
        </div>
      </div>
      {upload.error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-coral">
          {upload.error}
        </p>
      ) : null}
      {footer ? <div className="mt-4">{footer}</div> : null}
    </div>
  )
}
