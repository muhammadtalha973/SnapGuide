import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-line bg-ivory">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-md">
          <p className="text-[15px] font-extrabold tracking-tight text-ink">SnapGuide</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Turn photos of the unassembled parts and the finished object into a clear,
            illustrated assembly guide.
          </p>
        </div>
        <nav className="flex gap-6 text-sm font-semibold text-muted" aria-label="Footer">
          <Link
            to="/guides"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            My Guides
          </Link>
          <Link
            to="/pricing"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            Pricing
          </Link>
          <Link
            to="/privacy"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            Privacy
          </Link>
          <Link
            to="/terms"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            Terms
          </Link>
          <Link
            to="/refund"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            Refunds
          </Link>
          <Link
            to="/contact"
            className="text-muted transition-colors duration-150 hover:text-brand"
          >
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  )
}
