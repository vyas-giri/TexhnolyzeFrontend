import { useState, useCallback, useRef } from 'react'
import axios from 'axios'

const API_BASE = 'http://localhost:8001'

function useApi() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const abortControllerRef = useRef(null)

  const request = useCallback(async (options) => {
    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    setLoading(true)
    setError(null)

    try {
      const response = await axios({
        baseURL: API_BASE,
        ...options,
        signal: abortControllerRef.current.signal,
        headers: {
          Accept: 'application/json',
          ...(options.headers || {}),
        },
      })
      setData(response.data)
      return response.data
    } catch (err) {
      // Handle 401 Unauthorized - redirect to login
      if (err.response?.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
        return
      }
      // Ignore abort errors (expected when cancelling requests)
      if (err.name !== 'CanceledError') {
        setError(err)
      }
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const uploadFile = useCallback(async (endpoint, file, extraFields = {}) => {
    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('image', file)

    Object.entries(extraFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value)
      }
    })

    try {
      const response = await axios.post(`${API_BASE}${endpoint}`, formData, {
        signal: abortControllerRef.current.signal,
        headers: {
          ...extraFields.headers,
        },
      })
      setData(response.data)
      return response.data
    } catch (err) {
      // Handle 401 Unauthorized
      if (err.response?.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
        return
      }
      // Ignore abort errors
      if (err.name !== 'CanceledError') {
        setError(err)
      }
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    data,
    loading,
    error,
    request,
    uploadFile,
  }
}

export default useApi
