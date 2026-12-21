import { api } from './client'

// Returns { user, token }.
export async function register(values) {
  const { data } = await api.post('/auth/register', values)
  return data
}

// Returns { user, token }.
export async function login(values) {
  const { data } = await api.post('/auth/login', values)
  return data
}

// Returns { user }. Rejects with a 401 when the token is missing or invalid.
export async function fetchMe() {
  const { data } = await api.get('/auth/me')
  return data
}
