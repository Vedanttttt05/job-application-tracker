import { formatDate } from '../utils/format'
import Button from './Button'
import StatusBadge from './StatusBadge'

// One application: company, role, status, applied date, notes, and Edit/Delete.
export default function ApplicationCard({
  application,
  deleting,
  deleteDisabled,
  onEdit,
  onDelete,
}) {
  return (
    <article className="flex flex-col rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-neutral-900">{application.company}</h3>
          <p className="truncate text-sm text-neutral-600">{application.role}</p>
        </div>
        <StatusBadge status={application.status} />
      </div>

      <p className="mt-3 text-xs text-neutral-500">Applied {formatDate(application.appliedDate)}</p>

      {application.notes && (
        <p className="mt-2 line-clamp-2 text-sm text-neutral-600">{application.notes}</p>
      )}

      <div className="mt-auto flex justify-end gap-2 pt-4">
        <Button variant="secondary" onClick={() => onEdit(application)} disabled={deleting}>
          Edit
        </Button>
        <Button
          variant="danger-text"
          loading={deleting}
          disabled={deleteDisabled}
          onClick={() => onDelete(application)}
        >
          {deleting ? 'Deleting...' : 'Delete'}
        </Button>
      </div>
    </article>
  )
}
