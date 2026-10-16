import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import BackLink from './BackLink.jsx'

function backTarget(pathname) {
  if (pathname.startsWith('/guides/') || pathname === '/result') return '/guides'
  return '/'
}

export default function Layout() {
  const { pathname } = useLocation()
  const showBack = pathname !== '/'

  return (
    <div className="flex min-h-svh flex-col bg-ivory text-ink">
      <a
        href="#main-content"
        className="sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:m-0 focus:h-auto focus:w-auto focus:overflow-visible focus:rounded-lg focus:bg-paper focus:px-3 focus:py-2 focus:whitespace-normal"
      >
        Skip to content
      </a>
      <Navbar />
      {showBack ? (
        <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-6">
          <BackLink to={backTarget(pathname)} />
        </div>
      ) : null}
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
