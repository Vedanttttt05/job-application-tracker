// Status values mirror server/src/models/Application.js (STATUSES).
export const STATUSES = ['applied', 'interview', 'offer', 'rejected']

export const STATUS_LABELS = {
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
}

// Full class names, written out in full so Tailwind can find them in the source.
export const STATUS_BADGE_CLASSES = {
  applied: 'bg-blue-100 text-blue-700',
  interview: 'bg-amber-100 text-amber-800',
  offer: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

// Dates are stored as UTC midnight (the server parses 'YYYY-MM-DD' that way), so
// both helpers read the UTC date to keep the day from shifting in other time zones.

// ISO string -> 'YYYY-MM-DD' for <input type="date">.
export function toDateInput(iso) {
  if (!iso) return ''
  return new Date(iso).toISOString().slice(0, 10)
}

// ISO string -> readable date, e.g. 'Dec 21, 2026'.
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// Form values for a new application: status 'applied' and today's date (local calendar day).
export function newFormValues() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return { company: '', role: '', status: 'applied', appliedDate: today, notes: '' }
}

// Form values for editing an existing application (API object -> form strings).
export function toFormValues(application) {
  return {
    company: application.company ?? '',
    role: application.role ?? '',
    status: application.status ?? 'applied',
    appliedDate: toDateInput(application.appliedDate),
    notes: application.notes ?? '',
  }
}
