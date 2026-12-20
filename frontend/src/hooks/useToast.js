import { useState, useRef, useCallback } from 'react'

export function useToast() {
  const [toast, setToast] = useState({ message: '', visible: false })
  const timer = useRef(null)
  const showToast = useCallback((message) => {
    clearTimeout(timer.current)
    setToast({ message, visible: true })
    timer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2600)
  }, [])
  return { toast, showToast }
}
