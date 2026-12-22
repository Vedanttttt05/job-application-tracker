const NETWORK_MESSAGE = 'Cannot reach the server. Is it running?'
const FALLBACK_MESSAGE = 'Something went wrong. Please try again.'

// Turns an axios error into { message, fieldErrors } for the UI.
// fieldErrors maps a form field name to its message, e.g. { company: 'company is required' }.
export function getApiError(err) {
  if (!err?.response) {
    return { message: NETWORK_MESSAGE, fieldErrors: {} }
  }

  const data = err.response.data ?? {}
  const fieldErrors = {}
  for (const item of data.errors ?? []) {
    if (item.field && !fieldErrors[item.field]) {
      fieldErrors[item.field] = item.message
    }
  }

  return { message: data.message || FALLBACK_MESSAGE, fieldErrors }
}
