import { useState } from 'react'
import { createApplication, deleteApplication, updateApplication } from '../api/applications'
import ApplicationForm from '../components/ApplicationForm'
import ApplicationList from '../components/ApplicationList'
import Button from '../components/Button'
import StatsCards from '../components/StatsCards'
import StatusFilter from '../components/StatusFilter'
import { useApplications } from '../hooks/useApplications'
import { useAuth } from '../hooks/useAuth'
import { getApiError } from '../utils/errors'
import { newFormValues, toFormValues } from '../utils/format'

export default function DashboardPage() {
  const { user, logout } = useAuth()
  const {
    stats,
    statsLoading,
    statsError,
    applications,
    listLoading,
    listError,
    statusFilter,
    setStatusFilter,
    reload,
  } = useApplications()

  // panel is null (closed), { mode: 'create' }, or { mode: 'edit', application }.
  const [panel, setPanel] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [actionError, setActionError] = useState('')

  function openCreate() {
    setActionError('')
    setPanel({ mode: 'create' })
  }

  function openEdit(application) {
    setActionError('')
    setPanel({ mode: 'edit', application })
  }

  function closePanel() {
    setPanel(null)
  }

  // Rejections are shown by ApplicationForm, so errors are not caught here.
  async function handleSave(payload) {
    const submitted = panel
    try {
      if (submitted.mode === 'create') {
        await createApplication(payload)
      } else {
        await updateApplication(submitted.application._id, payload)
      }
    } catch (err) {
      // 404: the application was deleted elsewhere, so refresh the list. The form still shows the error.
      if (err.response?.status === 404) reload()
      throw err
    }
    // Close only the panel that was submitted; the user may have opened another meanwhile.
    setPanel((current) => (current === submitted ? null : current))
    reload()
  }

  async function handleDelete(application) {
    const label = `${application.company} (${application.role})`
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return

    setActionError('')
    setDeletingId(application._id)
    try {
      await deleteApplication(application._id)
      if (panel?.mode === 'edit' && panel.application._id === application._id) {
        setPanel(null)
      }
      reload()
    } catch (err) {
      // 404: the application was deleted elsewhere, so refresh the list to drop the stale card.
      if (err.response?.status === 404) reload()
      setActionError(getApiError(err).message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <span className="text-base font-semibold text-indigo-600">Job Tracker</span>
          <div className="flex items-center gap-3">
            {user && <span className="hidden text-sm text-neutral-600 sm:inline">{user.name}</span>}
            <Button variant="secondary" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <StatsCards
          stats={stats}
          loading={statsLoading}
          error={statsError}
          onRetry={reload}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <StatusFilter value={statusFilter} onChange={setStatusFilter} />
          <Button onClick={openCreate}>New application</Button>
        </div>

        {panel && (
          <ApplicationForm
            key={panel.mode === 'edit' ? panel.application._id : 'new'}
            title={panel.mode === 'edit' ? 'Edit application' : 'New application'}
            initialValues={
              panel.mode === 'edit' ? toFormValues(panel.application) : newFormValues()
            }
            isEdit={panel.mode === 'edit'}
            submitLabel={panel.mode === 'edit' ? 'Save changes' : 'Create application'}
            onSubmit={handleSave}
            onCancel={closePanel}
          />
        )}

        {actionError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {actionError}
          </div>
        )}

        <ApplicationList
          applications={applications}
          loading={listLoading}
          error={listError}
          statusFilter={statusFilter}
          deletingId={deletingId}
          onRetry={reload}
          onAdd={openCreate}
          onShowAll={() => setStatusFilter('all')}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      </main>
    </div>
  )
}
