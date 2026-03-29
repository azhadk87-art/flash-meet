// src/hooks/useToast.js
import { useState, useCallback, useRef } from 'react'

export default function useToast() {
  const [toast, setToast] = useState({ msg: '', type: 'info', show: false })
  const timerRef = useRef(null)

  const showToast = useCallback((msg, type = 'info') => {
    clearTimeout(timerRef.current)
    setToast({ msg, type, show: true })
    timerRef.current = setTimeout(() => setToast(t => ({ ...t, show: false })), 3500)
  }, [])

  return { toast, showToast }
}
