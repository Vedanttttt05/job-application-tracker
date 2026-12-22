import { STATUSES, STATUS_LABELS } from '../utils/format'

const OPTIONS = [
  { value: 'all', label: 'All' },
  ...STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

// Pill buttons to filter the list by status. 'all' means no filter.
export default function StatusFilter({ value, onChange }) {
  return (
    <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
      {OPTIONS.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
              active
                ? 'bg-indigo-600 text-white'
                : 'border border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
