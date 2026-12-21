import axios from 'axios'

const TOKEN_KEY = 'jat_token'

// Only these modules read or write the token, so the key lives in one place.
export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// AuthContext registers a function here so a 401 can log the user out.
let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

// A wrong password on these routes is also a 401, so they must not log out.
const AUTH_ROUTES = ['/auth/login', '/auth/register']

// baseURL '/api' is proxied to the Express server by the Vite dev server.
export const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = AUTH_ROUTES.some((route) => error.config?.url?.startsWith(route))

    if (error.response?.status === 401 && !isAuthRoute) {
      clearToken()
      unauthorizedHandler?.()
    }

    return Promise.reject(error)
  },
)
