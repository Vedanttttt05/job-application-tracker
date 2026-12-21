import Button from './Button'

const TILES = [
  { key: 'total', label: 'Total', dot: 'bg-indigo-500' },
  { key: 'applied', label: 'Applied', dot: 'bg-blue-500' },
  { key: 'interview', label: 'Interview', dot: 'bg-amber-500' },
  { key: 'offer', label: 'Offer', dot: 'bg-green-500' },
  { key: 'rejected', label: 'Rejected', dot: 'bg-red-500' },
]

// Five counts from GET /applications/stats. Shows placeholders while loading and an error with Retry.
export default function StatsCards({ stats, loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {TILES.map((tile) => (
          <div key={tile.key} className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
        <span>Could not load stats. {error}</span>
        <Button variant="secondary" onClick={onRetry} className="self-start sm:self-auto">
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
      {TILES.map((tile) => (
        <div key={tile.key} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <span className={`h-2 w-2 rounded-full ${tile.dot}`} aria-hidden="true" />
            {tile.label}
          </div>
          <p className="mt-2 text-2xl font-semibold text-neutral-900">{stats[tile.key]}</p>
        </div>
      ))}
    </div>
  )
}
