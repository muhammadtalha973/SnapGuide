import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function TextField({
  label,
  type = 'text',
  value,
  onChange,
  error,
  autoComplete,
  name,
}) {
  const id = useId()
  const errorId = useId()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={inputType}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={[
            'h-12 w-full rounded-2xl border bg-ivory-deep/40 px-4 text-sm text-ink outline-none transition-all duration-150',
            'placeholder:text-muted/70 focus:bg-paper',
            error
              ? 'border-coral focus:shadow-[0_0_0_4px_rgb(226_74_59_/_0.12)]'
              : 'border-line hover:border-brand/40 focus:border-brand focus:shadow-[0_0_0_4px_rgb(14_138_99_/_0.12)]',
            isPassword ? 'pr-12' : '',
          ].join(' ')}
        />
        {isPassword ? (
          <button
            type="button"
            className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-mint hover:text-brand"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-sm font-medium text-coral">
          {error}
        </p>
      ) : null}
    </div>
  )
}
