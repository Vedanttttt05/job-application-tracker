import { api } from './client'

// status is optional; pass undefined (or omit) to list every application.
export async function listApplications(status) {
  const { data } = await api.get('/applications', {
    params: status ? { status } : undefined,
  })
  return data
}

// Returns { applied, interview, offer, rejected, total }.
export async function getStats() {
  const { data } = await api.get('/applications/stats')
  return data
}

export async function createApplication(values) {
  const { data } = await api.post('/applications', values)
  return data
}

export async function updateApplication(id, values) {
  const { data } = await api.patch(`/applications/${id}`, values)
  return data
}

// The server replies 204 with no body, so nothing is returned.
export async function deleteApplication(id) {
  await api.delete(`/applications/${id}`)
}
