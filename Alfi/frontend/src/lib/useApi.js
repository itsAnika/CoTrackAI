import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

/*
 * Fetch JSON from the API. Re-fetches when the path/options or `refreshKey` change,
 * keeping the previous data visible while the new request is in flight. Ends the session on 401.
 */
export function useApi(path, options, refreshKey = 0) {
  const { sessionEnded } = useAuth()
  const requestKey = JSON.stringify([path, options ?? null, refreshKey])
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let active = true
    const [p, o] = JSON.parse(requestKey)
    api(p, o ?? undefined)
      .then((data) => active && setState({ key: requestKey, data, error: null }))
      .catch((error) => {
        if (!active) return
        if (error.status === 401) sessionEnded()
        setState((s) => ({ key: requestKey, data: s.data, error }))
      })
    return () => { active = false }
  }, [requestKey, sessionEnded])

  return { data: state.data, error: state.error, loading: state.key !== requestKey }
}

/* Translate an API error into the current language. */
export function errorText(error, app) {
  if (!error) return ''
  if (error.code === 'VALIDATION' && error.details?.rule === 'future') return app.errors.future
  return app.errors[error.code] || app.errors.SERVER_ERROR
}
