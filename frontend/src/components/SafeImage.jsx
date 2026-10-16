import { useState } from 'react'

function FallbackArt({ label }) {
  return (
    <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
      <rect width="320" height="240" fill="#F3E6D4" />
      <rect x="70" y="48" width="180" height="24" rx="4" fill="#D4B896" />
      <rect x="96" y="88" width="128" height="88" rx="8" fill="#C9A97A" />
      <rect x="108" y="100" width="104" height="48" rx="6" fill="#E8E4DC" />
      <rect x="110" y="176" width="16" height="36" rx="3" fill="#B08962" />
      <rect x="194" y="176" width="16" height="36" rx="3" fill="#B08962" />
    </svg>
  )
}

export default function SafeImage({ src, alt, className = '', style }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return <FallbackArt label={alt} />
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
