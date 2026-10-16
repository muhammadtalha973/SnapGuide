import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'
import { fetchCurrentUser, loginAccount, signupAccount } from '../services/api.js'
import { clearAuthToken, setAuthToken } from '../utils/authSession.js'
import { clearOwnerId, storeOwnerId } from '../utils/ownerSession.js'
import { saveQuota } from '../utils/guideQuota.js'

function applySession({ user, token }) {
  if (token) setAuthToken(token)
  if (user?.id) storeOwnerId(user.id)
  if (user) saveQuota(user)
  return user
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchCurrentUser()
      .then((next) => {
        if (cancelled) return
        if (next?.id) storeOwnerId(next.id)
        if (next) saveQuota(next)
        setUser(next)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const signup = useCallback(async (details) => {
    const payload = await signupAccount(details)
    const nextUser = applySession(payload)
    setUser(nextUser)
    return nextUser
  }, [])

  const login = useCallback(async (details) => {
    const payload = await loginAccount(details)
    const nextUser = applySession(payload)
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(() => {
    clearAuthToken()
    clearOwnerId()
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const next = await fetchCurrentUser()
    if (next?.id) storeOwnerId(next.id)
    if (next) saveQuota(next)
    setUser(next)
    return next
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      isAuthenticated: Boolean(user),
      signup,
      login,
      logout,
      refreshUser,
    }),
    [user, ready, signup, login, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
