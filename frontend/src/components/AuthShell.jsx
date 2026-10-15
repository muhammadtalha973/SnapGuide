import { Check } from 'lucide-react'

export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  panelTitle,
  panelText,
  highlights,
  children,
  footer,
}) {
  return (
    <section className="hero-glow">
      <div className="mx-auto grid max-w-5xl items-start gap-10 px-5 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <aside className="order-2 lg:order-1">
          <p className="inline-flex items-center rounded-full bg-mint px-3 py-1 text-xs font-bold text-brand">
            {eyebrow}
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {panelTitle}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted sm:text-base">{panelText}</p>

          <ul className="mt-6 flex max-w-md flex-col gap-2.5">
            {highlights.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-3 rounded-full border border-line bg-paper py-1 pl-1.5 pr-4 shadow-[0_10px_22px_-16px_rgb(20_52_60_/_0.55)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_16px_-8px_rgb(14_138_99_/_0.9)]">
                  <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-ink">{item}</span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="order-1 lg:order-2">
          <div className="soft-card rounded-[28px] p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6 border-t border-line pt-5">{footer}</div> : null}
          </div>
        </div>
      </div>
    </section>
  )
}
