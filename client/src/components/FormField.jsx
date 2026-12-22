const INPUT_BASE =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 disabled:bg-neutral-100'
const INPUT_VALID = 'border-neutral-300 focus:border-indigo-500 focus:ring-indigo-500'
const INPUT_INVALID = 'border-red-500 focus:border-red-500 focus:ring-red-500'

// A labelled input, select or textarea that shows the field's error message.
// Pass `as="select"` or `as="textarea"` for other controls; other props go to the control.
export default function FormField({
  id,
  label,
  error,
  as: Control = 'input',
  className = '',
  ...controlProps
}) {
  const invalid = Boolean(error)
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-neutral-700">
        {label}
      </label>
      <Control
        id={id}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        className={`${INPUT_BASE} ${invalid ? INPUT_INVALID : INPUT_VALID} ${className}`}
        {...controlProps}
      />
      {invalid && (
        <p id={errorId} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
