import { STATUS_BADGE_CLASSES, STATUS_LABELS } from '../utils/format'

// Shows an application status as a colored pill.
export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[status] ?? 'bg-neutral-100 text-neutral-700'}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
