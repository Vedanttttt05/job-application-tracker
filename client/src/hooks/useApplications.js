import { useCallback, useEffect, useState } from 'react'
import { getStats, listApplications } from '../api/applications'
import { getApiError } from '../utils/errors'

// Owns the dashboard data: stats, the filtered application list, and their loading/error state.
// Call reload() after any create, update or delete so both stay in step.
//
// Each result is stored with the request key it came from. A part is loading while the
// result on hand belongs to an older key, so no state is reset synchronously inside an effect.
export function useApplications() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [reloadKey, setReloadKey] = useState(0)

  const [statsResult, setStatsResult] = useState({ key: null, data: null, error: '' })
  const [listResult, setListResult] = useState({ key: null, data: [], error: '' })

  const statsKey = reloadKey
  const listKey = `${statusFilter}|${reloadKey}`

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    let cancelled = false

    getStats()
      .then((data) => {
        if (!cancelled) setStatsResult({ key: reloadKey, data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setStatsResult({ key: reloadKey, data: null, error: getApiError(err).message })
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    let cancelled = false
    const key = `${statusFilter}|${reloadKey}`

    listApplications(statusFilter === 'all' ? undefined : statusFilter)
      .then((data) => {
        if (!cancelled) setListResult({ key, data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setListResult({ key, data: [], error: getApiError(err).message })
      })

    return () => {
      cancelled = true
    }
  }, [statusFilter, reloadKey])

  const statsCurrent = statsResult.key === statsKey
  const listCurrent = listResult.key === listKey

  return {
    stats: statsCurrent ? statsResult.data : null,
    statsLoading: !statsCurrent,
    statsError: statsCurrent ? statsResult.error : '',
    applications: listResult.data,
    listLoading: !listCurrent,
    listError: listCurrent ? listResult.error : '',
    statusFilter,
    setStatusFilter,
    reload,
  }
}
