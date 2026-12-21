import { useState } from 'react'
import { getApiError } from '../utils/errors'
import { STATUSES, STATUS_LABELS } from '../utils/format'
import Button from './Button'
import FormField from './FormField'

const FIELD_NAMES = ['company', 'role', 'status', 'appliedDate', 'notes']

// Builds the request body. When editing, only fields that changed are sent.
// An empty applied date is left out: the server sets today for a new application,
// and an edit keeps the stored date.
function buildPayload(values, initialValues, isEdit) {
  const payload = {}
  for (const key of FIELD_NAMES) {
    const value = values[key]
    if (key === 'appliedDate' && !value) continue
    if (isEdit && value === initialValues[key]) continue
    payload[key] = value
  }
  return payload
}

// The one form for creating and editing. Pass initialValues from newFormValues() or
// toFormValues(). Give the form a new `key` when the application changes, since it keeps its own state.
// onSubmit(payload) should return a promise; a rejection shows the API's errors on the form.
export default function ApplicationForm({
  title,
  initialValues,
  isEdit = false,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(initialValues)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const payload = buildPayload(values, initialValues, isEdit)

    // Editing with nothing changed: there is nothing to save, so just close the form.
    if (isEdit && Object.keys(payload).length === 0) {
      onCancel()
      return
    }

    setSubmitting(true)
    setFormError('')
    setFieldErrors({})

    try {
      await onSubmit(payload)
    } catch (err) {
      const { message, fieldErrors: errors } = getApiError(err)
      setFieldErrors(errors)
      setFormError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            id="company"
            name="company"
            label="Company"
            value={values.company}
            onChange={handleChange}
            error={fieldErrors.company}
            disabled={submitting}
          />

          <FormField
            id="role"
            name="role"
            label="Role"
            value={values.role}
            onChange={handleChange}
            error={fieldErrors.role}
            disabled={submitting}
          />

          <FormField
            id="status"
            name="status"
            as="select"
            label="Status"
            value={values.status}
            onChange={handleChange}
            error={fieldErrors.status}
            disabled={submitting}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </FormField>

          <FormField
            id="appliedDate"
            name="appliedDate"
            type="date"
            label="Applied date"
            value={values.appliedDate}
            onChange={handleChange}
            error={fieldErrors.appliedDate}
            disabled={submitting}
          />

          <div className="md:col-span-2">
            <FormField
              id="notes"
              name="notes"
              as="textarea"
              rows={4}
              label="Notes"
              value={values.notes}
              onChange={handleChange}
              error={fieldErrors.notes}
              disabled={submitting}
              className="resize-y"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? 'Saving...' : submitLabel}
          </Button>
        </div>
      </form>
    </section>
  )
}
