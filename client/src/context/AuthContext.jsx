import { useCallback, useEffect, useMemo, useState } from 'react'
import * as authApi from '../api/auth'
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '../api/client'
import { AuthContext } from './createAuthContext'

// status: 'loading' while the saved session is checked, then 'authenticated' or 'anonymous'.

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Start as 'loading' only when a token is saved, so logged-out visitors skip the check.
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'anonymous'))

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
    setStatus('anonymous')
  }, [])

  // Restore the session on load. A 401 is also handled by the axios interceptor,
  // which calls logout through the handler registered below.
  useEffect(() => {
    setUnauthorizedHandler(logout)

    let cancelled = false
    if (getToken()) {
      authApi
        .fetchMe()
        .then(({ user: currentUser }) => {
          if (!cancelled) {
            setUser(currentUser)
            setStatus('authenticated')
          }
        })
        .catch(() => {
          if (!cancelled) {
            setStatus('anonymous')
          }
        })
    }

    return () => {
      cancelled = true
      setUnauthorizedHandler(null)
    }
  }, [logout])

  const login = useCallback(async (values) => {
    const data = await authApi.login(values)
    setToken(data.token)
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const register = useCallback(async (values) => {
    const data = await authApi.register(values)
    setToken(data.token)
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const value = useMemo(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
