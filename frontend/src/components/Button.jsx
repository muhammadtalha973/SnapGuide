import { Link } from 'react-router-dom'

const variants = {
  primary:
    'bg-brand text-white shadow-[0_10px_24px_-12px_rgb(14_138_99_/_0.85)] hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-[0_14px_28px_-12px_rgb(14_138_99_/_0.9)]',
  outline:
    'border border-line bg-paper text-ink hover:-translate-y-0.5 hover:border-brand hover:bg-mint-soft hover:text-brand',
  secondary:
    'border border-line bg-paper text-ink hover:-translate-y-0.5 hover:border-brand hover:bg-mint-soft hover:text-brand',
  mint: 'bg-mint text-brand hover:-translate-y-0.5 hover:bg-brand hover:text-white',
  ghost: 'bg-transparent text-ink hover:-translate-y-0.5 hover:bg-mint hover:text-brand',
}

const iconWrap = {
  primary: 'bg-white/15 text-white group-hover:bg-white/20',
  outline: 'bg-ivory text-ink group-hover:bg-mint group-hover:text-brand',
  secondary: 'bg-ivory text-ink group-hover:bg-mint group-hover:text-brand',
  mint: 'bg-white text-brand group-hover:bg-white/20 group-hover:text-white',
  ghost: 'bg-ivory text-ink group-hover:bg-mint group-hover:text-brand',
}

const sizes = {
  sm: 'h-10 text-sm',
  md: 'h-12 text-sm',
  lg: 'h-12 text-sm',
}

const iconBox = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-9 w-9',
}

export default function Button({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  icon: Icon,
  to,
  href,
  type = 'button',
  disabled = false,
  ...props
}) {
  const hasIcon = Boolean(Icon)
  const classes = [
    'group inline-flex shrink-0 cursor-pointer items-center font-bold whitespace-nowrap transition-all duration-150',
    'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0',
    'rounded-full',
    hasIcon ? 'gap-2.5 py-1 pl-1.5 pr-5' : 'justify-center gap-2 px-5',
    variants[variant],
    sizes[size],
    className,
  ].join(' ')

  const content = (
    <>
      {Icon ? (
        <span
          className={`flex ${iconBox[size]} items-center justify-center rounded-full transition-colors duration-150 ${iconWrap[variant]}`}
        >
          <Icon size={size === 'sm' ? 14 : 16} aria-hidden="true" />
        </span>
      ) : null}
      {children}
    </>
  )

  if (to && !disabled) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }

  if (href && !disabled) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    )
  }

  return (
    <button type={type} className={classes} disabled={disabled} {...props}>
      {content}
    </button>
  )
}
