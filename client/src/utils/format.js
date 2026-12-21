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
