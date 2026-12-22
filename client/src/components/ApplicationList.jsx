import { STATUS_LABELS } from '../utils/format'
import ApplicationCard from './ApplicationCard'
import Button from './Button'

// The grid of application cards, with loading, error and empty states.
export default function ApplicationList({
  applications,
  loading,
  error,
  statusFilter,
  deletingId,
  onRetry,
  onAdd,
  onShowAll,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-xl bg-neutral-200" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
        <span>Could not load applications. {error}</span>
        <Button variant="secondary" onClick={onRetry} className="self-start sm:self-auto">
          Retry
        </Button>
      </div>
    )
  }

  if (applications.length === 0) {
    if (statusFilter === 'all') {
      return (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
          <p className="font-medium text-neutral-900">No applications yet, add your first one</p>
          <Button className="mt-4" onClick={onAdd}>
            New application
          </Button>
        </div>
      )
    }

    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
        <p className="font-medium text-neutral-900">
          No {STATUS_LABELS[statusFilter].toLowerCase()} applications
        </p>
        <Button variant="secondary" className="mt-4" onClick={onShowAll}>
          Show all
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {applications.map((application) => (
        <ApplicationCard
          key={application._id}
          application={application}
          deleting={deletingId === application._id}
          deleteDisabled={deletingId !== null}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
