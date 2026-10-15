import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'
import { getSessionUser, mockLogin, mockLogout, mockSignup } from '../services/mockAuth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser())

  const signup = useCallback(async (details) => {
    const nextUser = await mockSignup(details)
    setUser(nextUser)
    return nextUser
  }, [])

  const login = useCallback(async (details) => {
    const nextUser = await mockLogin(details)
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(() => {
    mockLogout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      signup,
      login,
      logout,
    }),
    [user, signup, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
