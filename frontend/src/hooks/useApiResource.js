import { useCallback, useEffect, useRef, useState } from 'react'

const resourceCache = new Map()
const pageStateStore = new Map()

export function usePageState(key, initialValue) {
  const [value, setValue] = useState(() => {
    if (pageStateStore.has(key)) return pageStateStore.get(key)
    return typeof initialValue === 'function' ? initialValue() : initialValue
  })

  const setPersistedValue = useCallback(
    (updater) => {
      setValue((current) => {
        const next = typeof updater === 'function' ? updater(current) : updater
        pageStateStore.set(key, next)
        return next
      })
    },
    [key],
  )

  return [value, setPersistedValue]
}

export function useApiResource(fetcher, deps = [], { enabled = true, cacheKey } = {}) {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const dependencyKey = JSON.stringify(deps)
  const fullKey = cacheKey ? `${cacheKey}::${dependencyKey}` : null
  const [reloadToken, setReloadToken] = useState(0)
  const [state, setState] = useState(() => {
    if (enabled && fullKey && resourceCache.has(fullKey)) {
      return { data: resourceCache.get(fullKey), loading: false, error: null }
    }
    return { data: null, loading: enabled, error: null }
  })

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null })
      return undefined
    }
    if (reloadToken === 0 && fullKey && resourceCache.has(fullKey)) {
      setState({ data: resourceCache.get(fullKey), loading: false, error: null })
      return undefined
    }

    const controller = new AbortController()
    let active = true
    setState((current) => ({ data: current.data, loading: true, error: null }))
    Promise.resolve()
      .then(() => fetcherRef.current({ signal: controller.signal, force: reloadToken > 0 }))
      .then((data) => {
        if (!active) return
        if (fullKey) resourceCache.set(fullKey, data)
        setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return
        setState({ data: null, loading: false, error })
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [dependencyKey, enabled, fullKey, reloadToken])

  const reload = useCallback(() => setReloadToken((value) => value + 1), [])

  return {
    ...state,
    reload,
  }
}

export default useApiResource
