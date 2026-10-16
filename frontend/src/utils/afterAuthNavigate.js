export const GENERATE_NEXT = '/generate'

export function signupUrl(nextPath = GENERATE_NEXT) {
  return `/signup?next=${encodeURIComponent(nextPath)}`
}

export function loginUrl(nextPath = GENERATE_NEXT) {
  return `/login?next=${encodeURIComponent(nextPath)}`
}

export function navigateAfterAuth(navigate, nextPath) {
  if (nextPath === GENERATE_NEXT) {
    navigate(GENERATE_NEXT, { replace: true, state: { autoStart: true } })
    return
  }
  navigate(nextPath || '/', { replace: true })
}
