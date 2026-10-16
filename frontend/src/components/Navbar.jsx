import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LogIn, LogOut, Menu, UserPlus, X } from 'lucide-react'
import Button from './Button.jsx'
import { useAuth } from '../hooks/useAuth.js'

function Logo() {
  return (
    <Link
      to="/"
      className="group flex items-center gap-2.5 rounded-xl"
      aria-label="SnapGuide home"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm transition-colors duration-150 group-hover:bg-brand-dark">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <rect x="6" y="4.5" width="12" height="15" rx="1.8" fill="currentColor" />
          <path
            d="M9 9.2h6M9 12.2h6M9 15.2h3.6"
            stroke="#0E8A63"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-[17px] font-extrabold tracking-tight text-ink transition-colors duration-150 group-hover:text-brand">
        SnapGuide
      </span>
    </Link>
  )
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

const links = [
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/#examples', label: 'Examples' },
  { to: '/guides', label: 'My Guides' },
  { to: '/pricing', label: 'Pricing' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    function closeOnDesktop() {
      if (window.matchMedia('(min-width: 1024px)').matches) {
        setOpen(false)
      }
    }

    window.addEventListener('resize', closeOnDesktop)
    return () => window.removeEventListener('resize', closeOnDesktop)
  }, [])

  function handleLogout() {
    logout()
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-ivory/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
        <Logo />

        <nav
          className="hidden items-center gap-7 text-sm font-semibold text-muted lg:flex"
          aria-label="Primary"
        >
          {links.map((link) => {
            const active =
              (link.to === '/guides' && location.pathname.startsWith('/guides')) ||
              (link.to === '/pricing' && location.pathname === '/pricing')
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`transition-colors duration-150 hover:text-brand ${active ? 'text-brand' : 'text-muted'}`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <span className="flex items-center gap-2 rounded-full bg-mint px-2.5 py-1.5 text-sm font-semibold text-brand">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs text-white">
                  {initials(user.name)}
                </span>
                {user.name}
              </span>
              <Button variant="outline" size="sm" icon={LogOut} onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" icon={LogIn} to="/login">
                Log in
              </Button>
              <Button size="sm" icon={UserPlus} to="/signup">
                Sign up
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ink transition-colors duration-150 hover:bg-mint hover:text-brand lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-line bg-ivory px-5 py-4 lg:hidden">
          <nav className="flex flex-col gap-3 text-sm font-semibold" aria-label="Menu">
            {links.map((link) => {
              const active =
              (link.to === '/guides' && location.pathname.startsWith('/guides')) ||
              (link.to === '/pricing' && location.pathname === '/pricing')
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-lg px-1 py-1.5 transition-colors duration-150 hover:bg-mint hover:text-brand ${active ? 'bg-mint text-brand' : 'text-ink'}`}
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              )
            })}
            {location.pathname !== '/generate' ? (
              <Link
                to="/generate"
                className="rounded-lg px-1 py-1.5 text-ink transition-colors duration-150 hover:bg-mint hover:text-brand"
                onClick={() => setOpen(false)}
              >
                Generate a guide
              </Link>
            ) : null}
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-4">
              {user ? (
                <>
                  <p className="px-1 text-sm text-muted">Signed in as {user.name}</p>
                  <Button variant="outline" icon={LogOut} className="w-full justify-center" onClick={handleLogout}>
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" icon={LogIn} className="w-full justify-center" to="/login">
                    Log in
                  </Button>
                  <Button icon={UserPlus} className="w-full justify-center" to="/signup">
                    Sign up
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
